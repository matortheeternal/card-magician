import { outdatedExtensions, planUpdates } from './extensionService.js';
import { registryService } from './registryService.js';

describe('Extension update planning', () => {
    let releases;

    function release(version, dependencies = {}) {
        return { version, state: 'published', metadata: { dependencies } };
    }

    function extension(id, type, version, dependencies = {}) {
        return {
            catalog: { id, type, metadata: { version } },
            installed: { id, type, version: '1.0.0', metadata: { dependencies } }
        };
    }

    beforeEach(() => {
        releases = {};
        spyOn(registryService, 'versions')
            .and.callFake(async id => releases[id] ?? []);
    });

    async function plan(entries) {
        const installed = entries.map(entry => entry.installed).filter(Boolean);
        const catalog = entries.map(entry => entry.catalog);
        const rows = outdatedExtensions(installed, catalog);
        const updates = await planUpdates(rows, installed, catalog);
        return updates.map(update => [
            update.id, update.version, update.requested, update.requiredBy,
            update.error?.message ?? null
        ]);
    }

    it('finds installed extensions with newer catalog versions', () => {
        const entries = [
            extension('game', 'game', '2.0.0'), extension('frame', 'cardpart', '1.0.0')
        ];
        const rows = outdatedExtensions(
            entries.map(entry => entry.installed), entries.map(entry => entry.catalog)
        );
        expect(rows.map(row => row.id)).toEqual(['game']);
    });

    it('plans every update together with the dependencies they need', async () => {
        releases.frame = [release('1.2.0')];
        releases.art = [release('0.3.0')];
        releases.template = [release('1.1.0', { art: '^0.3', frame: '^1.2' })];
        expect(await plan([
            extension('frame', 'cardpart', '1.2.0'),
            extension('template', 'template', '1.1.0'),
            { catalog: { id: 'art', type: 'cardpart', metadata: { version: '0.3.0' } } }
        ])).toEqual([
            ['frame', '1.2.0', true, ['template'], null],
            ['art', '0.3.0', false, ['template'], null],
            ['template', '1.1.0', true, [], null]
        ]);
    });

    it('keeps back an update that breaks an installed dependent', async () => {
        releases.game = [release('2.0.0')];
        releases.frame = [release('1.1.0')];
        const entries = [
            extension('frame', 'cardpart', '1.1.0'),
            extension('game', 'game', '2.0.0'),
            extension('template', 'template', '1.0.0', { game: '^1.0' })
        ];
        expect(await plan(entries)).toEqual([
            ['frame', '1.1.0', true, [], null],
            ['game', null, false, [],
             'template requires game ^1.0, which 2.0.0 does not satisfy']
        ]);
    });

    it('keeps back an update without a compatible newer release', async () => {
        releases.game = [{ ...release('2.0.0'), metadata: {
            compatibility: { cardMagician: '>=999.0.0' }
        } }];
        expect(await plan([extension('game', 'game', '2.0.0')])).toEqual([
            ['game', null, false, [], 'No compatible update is available.']
        ]);
    });

    it('rolls back a conflicting update without discarding earlier ones', async () => {
        releases.frame = [release('2.0.0'), release('1.5.0')];
        releases.a = [release('1.1.0', { frame: '^2.0' })];
        releases.b = [release('1.1.0', { frame: '^1.0' })];
        expect(await plan([
            extension('a', 'template', '1.1.0'),
            extension('b', 'template', '1.1.0'),
            { catalog: { id: 'frame', type: 'cardpart', metadata: { version: '2.0.0' } },
                installed: { id: 'frame', type: 'cardpart', version: '1.0.0',
                    metadata: {} } }
        ])).toEqual([
            ['frame', '2.0.0', true, ['a'], null],
            ['a', '1.1.0', true, [], null],
            ['b', null, false, [], 'Conflicting dependency versions: frame']
        ]);
    });
});
