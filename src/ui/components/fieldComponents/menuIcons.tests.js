import { hasMenuIcon, menuPrefixIcon } from './menuIcons.js';

describe('menuIcons', () => {
    it('shows an image before a swatch', () => {
        const option = { imageUrl: '/a.png', swatchColor: '#ff0000' };
        expect(menuPrefixIcon(option))
            .toBe('<img class="icon" data-slot="prefix" src="/a.png" />');
    });

    it('shows a swatch of a hex color', () => {
        expect(menuPrefixIcon({ swatchColor: '#d5cfb5' })).toBe(
            '<span class="icon swatch" data-slot="prefix" '
            + 'style="background: #d5cfb5"></span>'
        );
    });

    it('shows nothing for options without an icon or a valid color', () => {
        expect(menuPrefixIcon(undefined)).toBe('');
        expect(menuPrefixIcon({ name: 'Auto' })).toBe('');
        expect(menuPrefixIcon({ swatchColor: 'red; display: none' })).toBe('');
    });

    it('finds icons in submenus', () => {
        const group = { items: [{ id: 'auto' }, { id: 'red', swatchColor: '#f00' }] };
        expect(hasMenuIcon(group)).toBeTrue();
        expect(hasMenuIcon({ items: [{ id: 'auto' }] })).toBeFalse();
        expect(hasMenuIcon({ imageUrl: '/a.png' })).toBeTrue();
    });
});
