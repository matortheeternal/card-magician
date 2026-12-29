import resolveTypeIcon from './resolveTypeIcon.js';

describe('resolveTypeIcon', () => {
    it('maps single card types to their icon key', () => {
        expect(resolveTypeIcon('Creature')).toBe('creature');
        expect(resolveTypeIcon('Legendary Creature')).toBe('creature');
        expect(resolveTypeIcon('Instant')).toBe('instant');
        expect(resolveTypeIcon('Sorcery')).toBe('sorcery');
        expect(resolveTypeIcon('Enchantment')).toBe('enchantment');
        expect(resolveTypeIcon('Artifact')).toBe('artifact');
        expect(resolveTypeIcon('Basic Land')).toBe('land');
        expect(resolveTypeIcon('Legendary Planeswalker')).toBe('planeswalker');
    });

    it('returns multitype when multiple card types are present', () => {
        expect(resolveTypeIcon('Artifact Creature')).toBe('multitype');
        expect(resolveTypeIcon('Land Creature')).toBe('multitype');
        expect(resolveTypeIcon('Enchantment Artifact')).toBe('multitype');
    });

    it('returns none when no known card type is present', () => {
        expect(resolveTypeIcon('')).toBe('none');
        expect(resolveTypeIcon('Legendary')).toBe('none');
    });
});
