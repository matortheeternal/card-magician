import MakeManaCostAdapter from './ManaCostAdapter.js';
import { useGame } from '../../../../../src/shared/testing/gameFixture.js';

describe('ManaCostAdapter', () => {
    useGame('magic');

    it('stores symbols in their own order and with braces', async () => {
        const { ManaCost } = activeGame.ManaScribe;
        const ManaCostAdapter = MakeManaCostAdapter(class {}, ManaCost);
        const adapter = new ManaCostAdapter();
        const node = await adapter.encode(ManaCost.parse('{G}{15}{2/W}'));
        expect(node.data).toBe('{G}{15}{2/W}');
        expect((await adapter.decode(node)).toString(true, false)).toBe('{G}{15}{2/W}');
    });
});
