import platform from '../../shared/platformAdapter.js';
import ExportArtifact from './ExportArtifact.js';
import { walkTheDag } from './exporterDag.js';

function deferred() {
    let resolve, reject;
    const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
    return { promise, resolve, reject };
}

class TestArtifact extends ExportArtifact {
    constructor(name, { background = false, log }) {
        super();
        this.name = name;
        this.background = background;
        this.log = log;
        this.buffer = deferred();
    }

    get savesInBackground() {
        return this.background;
    }

    async toBuffer() {
        this.log.push(`encode ${this.name}`);
        return this.buffer.promise;
    }

    cleanup() {
        this.log.push(`cleanup ${this.name}`);
    }
}

function producer(artifacts, log) {
    return {
        id: 'Test',
        metadata: { id: 'Test', label: 'Test Files' },
        folder: 'test',
        saveOutputs: true,
        async *produce() {
            for (const artifact of artifacts) {
                log.push(`produce ${artifact.name}`);
                yield { filePath: `${artifact.name}.bin`, artifact };
            }
        }
    };
}

function node(exporter, children = []) {
    return { id: exporter.id, value: exporter, children };
}

function artifactsNamed(names, log, background = false) {
    return names.map(name => new TestArtifact(name, { background, log }));
}

async function settle() {
    for (let i = 0; i < 10; i++)
        await new Promise(resolve => { setTimeout(resolve, 0); });
}

function track(promise) {
    const state = { finished: false };
    state.promise = promise.then(() => { state.finished = true; });
    return state;
}

describe('walkTheDag', () => {
    let log, writes, previousProject;

    beforeEach(() => {
        log = [];
        writes = [];
        previousProject = window.activeProject;
        window.activeProject = { folderPath: '/project' };
        spyOn(platform, 'getJoinedPath')
            .and.callFake(async (...parts) => parts.join('/'));
        spyOn(platform, 'writeBinaryFile').and.callFake(async filePath => {
            writes.push(filePath);
        });
    });

    afterEach(() => {
        window.activeProject = previousProject;
    });

    it('saves each output before the next unless it saves in background', async () => {
        const artifacts = artifactsNamed(['a', 'b'], log);
        const walk = walkTheDag([node(producer(artifacts, log))]);
        await settle();
        expect(log).toEqual(['produce a', 'encode a']);
        artifacts[0].buffer.resolve(new Uint8Array([1]));
        await settle();
        expect(log).toEqual(['produce a', 'encode a', 'produce b', 'encode b']);
        artifacts[1].buffer.resolve(new Uint8Array([2]));
        await walk;
        expect(writes).toEqual(['/project/dist/test/a.bin', '/project/dist/test/b.bin']);
    });

    it('produces the next outputs while up to three save in the background', async () => {
        const artifacts = artifactsNamed(['a', 'b', 'c', 'd', 'e'], log, true);
        const walk = track(walkTheDag([node(producer(artifacts, log))]));
        await settle();
        expect(log.filter(entry => entry.startsWith('produce'))).toEqual(
            ['produce a', 'produce b', 'produce c']
        );

        artifacts[1].buffer.resolve(new Uint8Array([2]));
        await settle();
        expect(log).toContain('produce d');
        expect(log).not.toContain('produce e');

        for (const artifact of artifacts) artifact.buffer.resolve(new Uint8Array([1]));
        await walk.promise;
        expect(walk.finished).toBeTrue();
        expect(writes.length).toBe(5);
    });

    it('finishes only after every background save has been written', async () => {
        const [artifact] = artifactsNamed(['a'], log, true);
        const walk = track(walkTheDag([node(producer([artifact], log))]));
        await settle();
        expect(walk.finished).toBeFalse();
        artifact.buffer.resolve(new Uint8Array([1]));
        await walk.promise;
        expect(writes).toEqual(['/project/dist/test/a.bin']);
    });

    it('fails the export when a background save fails', async () => {
        const artifacts = artifactsNamed(['a', 'b'], log, true);
        const walk = walkTheDag([node(producer(artifacts, log))]);
        artifacts[0].buffer.reject(new Error('disk full'));
        artifacts[1].buffer.resolve(new Uint8Array([2]));
        await expectAsync(walk).toBeRejectedWithError('disk full');
    });

    it('cleans up a transformed artifact once its background save is done', async () => {
        const source = new TestArtifact('sheet', { log });
        const card = new TestArtifact('card', { background: true, log });
        const child = {
            id: 'Child',
            metadata: { id: 'Child' },
            folder: 'child',
            saveOutputs: true,
            async *transform() {
                yield { filePath: 'card.bin', artifact: card };
            }
        };
        const parent = { ...producer([source], log), saveOutputs: false };
        const walk = walkTheDag([node(parent, [node(child)])]);
        await settle();
        expect(log).not.toContain('cleanup card');
        card.buffer.resolve(new Uint8Array([1]));
        await walk;
        await settle();
        expect(log).toContain('cleanup card');
    });

    describe('reporting', () => {
        function recorder() {
            const events = [];
            return {
                events,
                status: message => events.push(['status', message]),
                output: exporter => events.push(['output', exporter.id]),
                saved: (name, unchanged) => events.push(['saved', name, unchanged])
            };
        }

        it('names the exporters that save, and each file once it is saved', async () => {
            const [artifact] = artifactsNamed(['a'], log);
            const reporter = recorder();
            const nodes = [node(producer([artifact], log))];
            const walk = walkTheDag(nodes, null, { reporter });
            artifact.buffer.resolve(new Uint8Array([1]));
            await walk;
            expect(reporter.events).toEqual([
                ['status', 'Exporting Test Files'],
                ['output', 'Test'],
                ['saved', 'a.bin', false]
            ]);
        });

        function previouslyExported(name) {
            const [artifact] = artifactsNamed([name], log);
            artifact.card = { baseName: name };
            artifact.hash = async () => 'same';
            artifact.buffer.resolve(new Uint8Array([1]));
            window.activeProject.getImageExport = () => ({
                hash: 'same',
                filePath: `test/${name}.bin`
            });
            window.activeProject.trackExport = () => {};
            return artifact;
        }

        it('says when a file is skipped because it is unchanged', async () => {
            const artifact = previouslyExported('a');
            spyOn(platform, 'checkFileExists').and.resolveTo(true);
            const reporter = recorder();
            await walkTheDag([node(producer([artifact], log))], null, { reporter });
            expect(reporter.events.at(-1)).toEqual(['saved', 'a.bin', true]);
            expect(writes).toEqual([]);
        });

        it('saves an unchanged file again when it was deleted', async () => {
            const artifact = previouslyExported('a');
            spyOn(platform, 'checkFileExists').and.resolveTo(false);
            const reporter = recorder();
            await walkTheDag([node(producer([artifact], log))], null, { reporter });
            expect(reporter.events.at(-1)).toEqual(['saved', 'a.bin', false]);
            expect(writes).toEqual(['/project/dist/test/a.bin']);
        });

        it('describes internal exporters by the exporters that use them', async () => {
            const source = new TestArtifact('sheet', { log });
            const sheets = {
                ...producer([source], log),
                metadata: { id: 'Sheets', internal: true },
                saveOutputs: false
            };
            const images = {
                id: 'Images',
                metadata: { id: 'Images', label: 'Images' },
                folder: 'images',
                saveOutputs: true,
                async *transform() {}
            };
            const reporter = recorder();
            await walkTheDag([node(sheets, [node(images)])], null, { reporter });
            expect(reporter.events[0]).toEqual(['status', 'Exporting Images']);
        });
    });
});
