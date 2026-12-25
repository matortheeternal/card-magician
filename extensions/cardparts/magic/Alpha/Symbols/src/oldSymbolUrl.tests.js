import oldSymbolUrl from './oldSymbolUrl.js';

function fileOf(symbol, style) {
    return oldSymbolUrl(symbol, style)?.split('/assets/')[1];
}

describe('oldSymbolUrl', () => {
    const white = { raw: 'W', type: 'coloredMana' };
    let previousGame;

    beforeEach(() => {
        previousGame = window.activeGame;
        window.activeGame = { customManaSymbols: { artwork: () => null } };
    });

    afterEach(() => {
        window.activeGame = previousGame;
    });

    it('changes white mana and the tap symbol with the style', () => {
        const tap = { raw: 'T', type: 'tap' };
        expect(fileOf(white, 'original')).toBe('original/w.webp');
        expect(fileOf(white, 'fourthEdition')).toBe('fourthEdition/w.webp');
        expect(fileOf(tap, 'original')).toBe('original/t.webp');
    });

    it('shares the other colors between the styles', () => {
        const blue = { raw: 'U', type: 'coloredMana' };
        expect(fileOf(blue, 'original')).toBe('shared/u.webp');
        expect(fileOf(blue, 'fourthEdition')).toBe('shared/u.webp');
    });

    it('leaves symbols without an old drawing to the game', () => {
        expect(oldSymbolUrl({ raw: '3', type: 'genericMana' }, 'original')).toBeNull();
        expect(oldSymbolUrl({ raw: 'W/U', type: 'hybridMana' }, 'original')).toBeNull();
    });

    it('leaves replaced symbols to the custom artwork', () => {
        window.activeGame.customManaSymbols.artwork = () => ({});
        expect(oldSymbolUrl(white, 'original')).toBeNull();
    });
});
