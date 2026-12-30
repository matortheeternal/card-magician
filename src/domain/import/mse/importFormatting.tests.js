import { importMseFile } from './importMse.js';
import MseFileAdapter from './MseFileAdapter.js';
import { useGame } from '../../../shared/testing/gameFixture.js';

describe('MSE rules text formatting import', () => {
    useGame('magic');

    it('preserves non-reminder MSE italics and bold as inline formatting', async () => {
        spyOn(MseFileAdapter, 'load').and.resolveTo({
            setInfo: async () => ({
                card: [{
                    name: 'Flavorful',
                    rule_text: '<i-auto>Landfall</i-auto> — Draw a card.\n'
                        + '<i>Plot Armor</i> — Prevent all damage.\n'
                        + 'Flying <i-auto>(This creature can\'t be blocked.)</i-auto>\n'
                        + '<b>Note:</b> <i-flavor>Heroic Stand</i-flavor> — Scry 1.'
                }],
                mse_version: '2.6.0', game: 'magic', game_version: '2026-09-06',
                stylesheet: 'm15-altered', stylesheet_version: '2026-09-06',
                set_info: {}
            })
        });
        const [project] = await importMseFile('test.mse-set');
        expect(project.cards[0].front.rulesText).toBe(
            'Landfall — Draw a card.\n'
            + '_Plot Armor_ — Prevent all damage.\n'
            + 'Flying (This creature can\'t be blocked.)\n'
            + '*Note:* _Heroic Stand_ — Scry 1.'
        );
    });
});
