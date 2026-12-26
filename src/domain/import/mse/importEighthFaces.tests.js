import { importFront, importStyled } from '../../../shared/testing/mseFixture.js';
import { useGame } from '../../../shared/testing/gameFixture.js';

describe('MSE 2003 double-faced import', () => {
    useGame('magic');

    const delver = {
        name: 'Delver of Secrets', casting_cost: 'U', super_type: 'Creature',
        sub_type: 'Human Wizard', power: '1', toughness: '1', rarity: 'uncommon',
        name_2: 'Insectile Aberration', super_type_2: 'Creature',
        sub_type_2: 'Human Insect', card_color_2: 'blue', power_2: '3', toughness_2: '2',
        rule_text_2: 'Flying'
    };

    it('imports both faces with day and night symbols by default', async () => {
        const { front, back } = await importStyled('new-doublefaced', delver);
        expect([front.template, back.template])
            .toEqual(['magic/Eighth/Main', 'magic/Eighth/Main']);
        expect([front.faceSymbol, back.faceSymbol]).toEqual(['day', 'night']);
        expect([front.power, back.power]).toEqual(['1', '3']);
        expect(back.rulesText).toBe('Flying');
        expect(back.colorOverride).toEqual(['u']);
        expect(back.rarity).toBe('uncommon');
        expect([front.frame, back.frame]).toEqual(['standard', 'standard']);
    });

    it('imports chosen transformation symbols and the back rarity', async () => {
        const prefix = 'position default, background default, rim default, icon default';
        const { front, back } = await importStyled('new-doublefaced', {
            ...delver, rarity_2: 'rare',
            transformation: `${prefix}, compass`, transformation_2: `${prefix}, none`
        });
        expect([front.faceSymbol, back.faceSymbol]).toEqual(['compass', 'none']);
        expect(back.rarity).toBe('rare');
    });

    it('imports a creature that turns into a planeswalker', async () => {
        const { front, back } = await importStyled('new-doublefaced-sparker', {
            name: 'Kytheon', super_type: 'Legendary Creature', rule_text: 'One\n\nTwo',
            name_2: 'Gideon', super_type_2: 'Planeswalker', loyalty_2: '4',
            loyalty_cost_4: '+2', loyalty_cost_6: '0',
            rule_text_2: 'Attack Gideon.\nStatic.\nBecome a creature.'
        });
        expect(front.template).toBe('magic/Eighth/Main');
        expect(front.rulesText).toBe('One\n\nTwo');
        expect(front.otherFrameOptions).toBeUndefined();
        expect(back.template).toBe('magic/Eighth/Walker');
        expect(back.loyalty).toBe('4');
        expect(back.rulesText).toBe('+2: Attack Gideon.\nStatic.\n0: Become a creature.');
        expect(back.otherFrameOptions).toEqual({ tall: false });
        expect(back.nyxStyle).toBeUndefined();
    });
});

describe('MSE 2003 planeswalker import', () => {
    useGame('magic');

    const chandra = {
        name: 'Chandra Nalaar', casting_cost: '3RR', super_type: 'Planeswalker',
        loyalty: '6', loyalty_cost_1: '+1', loyalty_cost_2: '\u2013X',
        loyalty_cost_3: '-8',
        rule_text: 'Deals 1 damage.\nDeals X damage.\nDeals 10 damage.'
    };

    it('joins each loyalty cost with its ability', async () => {
        const front = await importFront('new-planeswalker', chandra);
        expect(front.template).toBe('magic/Eighth/Walker');
        expect(front.loyalty).toBe('6');
        expect(front.rulesText).toBe(
            '+1: Deals 1 damage.\n-X: Deals X damage.\n-8: Deals 10 damage.'
        );
        expect(front.frame).toBe('standard');
        expect(front.otherFrameOptions).toEqual({ tall: false });
    });

    it('keeps static abilities and soft line breaks in their own slot', async () => {
        const front = await importFront('new-planeswalker', {
            loyalty_cost_2: '+1',
            rule_text: 'Static<soft-line>\n</soft-line>text.\nPlus ability.'
        });
        expect(front.rulesText).toBe('Static text.\n+1: Plus ability.');
    });

    it('uses the tall text box for four abilities', async () => {
        const front = await importFront('new-planeswalker-4abil', {
            ...chandra, loyalty_cost_4: '-9', rule_text: 'A\nB\nC\nD'
        });
        expect(front.rulesText).toBe('+1: A\n-X: B\n-8: C\n-9: D');
        expect(front.otherFrameOptions).toEqual({ tall: true });
    });

    it('imports the black promo frame', async () => {
        const front = await importFront('new-planeswalker-promo-black', chandra);
        expect(front.template).toBe('magic/Eighth/Walker');
        expect(front.frame).toBe('blackPromo');
    });

    it('imports both faces of a double-faced planeswalker', async () => {
        const { front, back } = await importStyled('new-planeswalker-doublefaced', {
            ...chandra, name_2: 'Back', super_type_2: 'Planeswalker', loyalty_2: '3',
            rule_text_2: 'First\nSecond\nThird',
            loyalty_cost_4: '0', loyalty_cost_5: '-1', loyalty_cost_6: '-3'
        });
        expect([front.template, back.template])
            .toEqual(['magic/Eighth/Walker', 'magic/Eighth/Walker']);
        expect([front.loyalty, back.loyalty]).toEqual(['6', '3']);
        expect(front.rulesText).toContain('-X: Deals X damage.');
        expect(back.rulesText).toBe('0: First\n-1: Second\n-3: Third');
        expect([front.faceSymbol, back.faceSymbol]).toEqual(['day', 'night']);
    });
});

describe('MSE 2003 token, emblem and land import', () => {
    useGame('magic');

    it('imports tokens with their frame and centering defaults', async () => {
        const looks = {
            'new-token': ['standard', 'disabled'],
            'new-token-clear': ['clear', 'disabled'],
            'new-token-nyx': ['standard', 'standard']
        };
        for (const [stylesheet, look] of Object.entries(looks)) {
            const front = await importFront(stylesheet, { card_color: 'white' });
            expect(front.template).toBe('magic/Eighth/Token');
            expect([front.frame, front.nyxStyle]).withContext(stylesheet).toEqual(look);
            expect(front.centerText).toBe('short');
            expect(front.rarity).toBe('token');
            expect(front.colorOverride).toEqual(['w']);
        }
    });

    it('reads the hybrid type line option of tokens', async () => {
        const front = await importFront('new-token', {}, { grey_hybrid_typeline: 'no' });
        expect(front.hybridBlendStyle).toBe('hybrid');
    });

    it('imports emblems', async () => {
        const fields = { name: 'Elspeth', rule_text: 'Creatures you control get +2/+2.' };
        const front = await importFront('new-emblem', fields);
        const centered = await importFront(
            'new-emblem', fields, { center_text: 'always' }
        );
        expect(front.template).toBe('magic/Eighth/Emblem');
        expect(front.rarity).toBe('emblem');
        expect(front.centerText).toBe('short');
        expect(centered.centerText).toBe('always');
    });

    it('imports Zendikar and Unhinged full-art lands', async () => {
        const forest = {
            name: 'Forest', super_type: 'Basic Land', sub_type: 'Forest',
            rarity: 'basic land', card_color: 'green, land'
        };
        const zendikar = await importFront('new-textless-land', forest);
        const unhinged = await importFront('new-unland', forest);
        expect([zendikar.template, unhinged.template])
            .toEqual(['magic/Eighth/Land', 'magic/Eighth/Land']);
        expect([zendikar.frame, unhinged.frame]).toEqual(['zendikar', 'unhinged']);
        expect(zendikar.rarity).toBe('land');
        expect(zendikar.colorOverride).toBeUndefined();
    });

    it('colors a land without a subtype by its mana watermark', async () => {
        const land = {
            name: 'Isle', super_type: 'Land', watermark: 'mana symbol blue'
        };
        const front = await importFront('new-textless-land', land);
        const chosen = await importFront('new-textless-land', {
            ...land, card_color: 'red, land'
        });
        expect(front.colorOverride).toEqual(['u', 'l']);
        expect(front.watermark).toBeUndefined();
        expect(chosen.colorOverride).toEqual(['r', 'l']);
    });
});
