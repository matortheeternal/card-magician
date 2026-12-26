import {
    computedMenuIcons, hasMenuIcon, menuPrefixIcon, resolveIconOption
} from './menuIcons.js';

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

    it('shows the icon of the choice an option computes for the card face', () => {
        const auto = { id: 'auto', compute: face => `colors/${face.color}` };
        const red = { id: 'colors/red', imageUrl: '/red.png' };
        const options = [auto, { id: 'colors', items: [red] }];

        expect(resolveIconOption(auto, options, { color: 'red' })).toBe(red);
        expect(resolveIconOption(auto, options, { color: 'none' })).toBe(auto);
        expect(resolveIconOption(auto, options, undefined)).toBe(auto);
        expect(resolveIconOption(red, options, { color: 'red' })).toBe(red);
    });

    it('shows both colors a swatch computes for the card face', () => {
        const option = { swatchColor: face => face.colors };
        expect(menuPrefixIcon(option, { colors: ['#f00', '#0f0'] }))
            .toContain('linear-gradient(90deg, #f00 50%, #0f0 50%)');
        expect(menuPrefixIcon(option)).toBe('');
    });

    it('reports different computed icons once the card face changes them', () => {
        const options = [
            { id: 'auto', compute: face => face.symbol },
            { id: 'sun', imageUrl: '/sun.png' },
            { id: 'moon', imageUrl: '/moon.png' }
        ];
        const sun = computedMenuIcons(options, { symbol: 'sun' });
        expect(computedMenuIcons(options, { symbol: 'sun', name: 'New' })).toBe(sun);
        expect(computedMenuIcons(options, { symbol: 'moon' })).not.toBe(sun);
    });
});
