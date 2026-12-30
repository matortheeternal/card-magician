import { importCard } from './importMse.js';
import { useGame } from '../../../shared/testing/gameFixture.js';

async function importStyled(stylesheet, styling) {
    const failures = [];
    const mseCard = {
        name: 'Test', stylesheet, has_styling: 'true', styling_data: styling
    };
    const card = await importCard({ stylesheet }, mseCard, {},
                                  error => failures.push(error.message));
    expect(failures).toEqual([]);
    return card.front;
}

describe('MSE styling import', () => {
    useGame('magic');

    it('imports the inverted common symbol only when enabled', async () => {
        const enabled = await importStyled('m15-altered', {
            inverted_common_symbol: 'yes'
        });
        const disabled = await importStyled('m15-altered', {
            inverted_common_symbol: 'no'
        });
        expect(enabled.commonSymbolStyle).toBe('inverted');
        expect(disabled.commonSymbolStyle).toBe('standard');
    });

    it('defaults center text to each style\'s MSE initial value', async () => {
        const main = await importStyled('m15-altered', {});
        const token = await importStyled('m15-mainframe-tokens', {});
        const neverToken = await importStyled('m15-mainframe-tokens', {
            center_text: 'never'
        });
        expect(main.centerText).toBe('never');
        expect(token.centerText).toBe('short');
        expect(neverToken.centerText).toBe('never');
    });

    it('imports the looks and page styles of adventures', async () => {
        const importAdventure = styling => importStyled('m15-adventure', styling);
        const dark = await importAdventure({ frames: 'borderless, nyx' });
        const paper = await importAdventure({
            frames: 'borderless',
            other_options: 'use pages on borderless',
            left_style: 'name page'
        });
        const spotlight = await importAdventure({ frames: 'Spotlight' });
        expect([dark.frame, dark.artSize]).toEqual(['borderlessDark', 'borderless']);
        expect([paper.frame, paper.artSize]).toEqual(['normal', 'borderless']);
        expect([paper.pageLayout, paper.pageStyle]).toEqual(['custom', 'name']);
        expect(spotlight.frame).toBe('spotlight');
    });

    it('imports the layouts of omens and reversed adventures', async () => {
        const importAdventure = styling => importStyled('m15-adventure', styling);
        const omen = await importAdventure({ left_style: 'name and type omen page' });
        const reversed = await importAdventure({
            frames: 'Reversed', right_style: 'name flat page'
        });
        expect(omen.pageLayout).toBe('omen');
        expect(reversed.frame).toBe('normal');
        expect([reversed.pageLayout, reversed.pageStyle, reversed.reversePages])
            .toEqual(['custom', 'name_flat', true]);
    });

    it('imports classic frame options from the old style', async () => {
        const face = await importStyled('old', {
            alpha_style_blending: 'yes',
            colored_nonbasic_land_trim: '',
            type_of_gradient_multicolor: 'trim only',
            eldrazi_colorless: 'yes'
        });
        expect(face.template).toBe('magic/Classic/Main');
        expect(face.frame).toBe('classic');
        expect(face.dualLandBlend).toBe('alpha');
        expect(face.nonbasicLandColoring).toBe('none');
        expect(face.multicolorGradient).toBe('trim');
        expect(face.artifactGradient).toBe('full');
        expect(face.colorlessStyle).toBe('eldrazi');
    });

    it('imports the classic shifted style into the shifted frame', async () => {
        const face = await importStyled('classicshifted', {});
        expect(face.template).toBe('magic/Classic/Main');
        expect(face.frame).toBe('shifted');
    });

    it('imports classic art background styles as frameless or borderless', async () => {
        const bordered = await importStyled('old-artbg', { display_border: 'yes' });
        const borderless = await importStyled('classicshifted-artbg', {});
        expect(bordered.frame).toBe('classic');
        expect(bordered.artSize).toBe('frameless');
        expect(borderless.frame).toBe('shifted');
        expect(borderless.artSize).toBe('borderless');
    });

    it('imports the classic clear style with its opacity and border', async () => {
        const face = await importStyled('old-clear', {
            frame_opacity: '40', border_visible: 'no'
        });
        expect(face.template).toBe('magic/Classic/Main');
        expect(face.frame).toBe('clear');
        expect(face.frameOpacity).toBe(40);
        expect(face.artSize).toBe('borderless');
    });

    it('imports classic tokens and sagas into their templates', async () => {
        const token = await importStyled('old-token', {
            type_of_gradient_multicolor: 'trim only'
        });
        const saga = await importStyled('old-saga', {});
        expect(token.template).toBe('magic/Classic/Token');
        expect(token.multicolorGradient).toBe('trim');
        expect(saga.template).toBe('magic/Classic/Saga');
        expect(saga.colorlessStyle).toBe('eldrazi');
    });

    it('imports m15-saga class cards into the M15 Class template', async () => {
        const failures = [];
        const mseCard = {
            name: 'Wizard Class',
            stylesheet: 'm15-saga',
            has_styling: 'true',
            styling_data: { other_options: 'class' },
            super_type: 'Enchantment',
            sub_type: 'Class',
            chapter_text: '<i>(Custom class reminder text.)</i>',
            level_1_text: 'You have no maximum hand size.',
            level_9_text: '<sym>2U</sym>:',
            level_2: 'Level 2',
            level_2_text: 'When this Class becomes level 2, draw two cards.',
            level_10_text: '',
            level_3: 'Size 5',
            level_3_text: 'Whenever you draw a card, draw another.'
        };
        const card = await importCard(
            { stylesheet: 'm15-saga' },
            mseCard,
            {},
            error => failures.push(error.message)
        );
        expect(failures).toEqual([]);
        expect(card.front.template).toBe('magic/M15/Class');
        expect(card.front.preText).toBe('(Custom class reminder text.)');
        expect(card.front.rulesText).toBe(
            'You have no maximum hand size.\n\n'
            + '{2}{U}: Level 2\n'
            + 'When this Class becomes level 2, draw two cards.\n\n'
            + ': Size 5\n'
            + 'Whenever you draw a card, draw another.'
        );
    });
});
