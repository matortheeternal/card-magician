import DOMPurify from 'dompurify';
import { renderSetSymbol } from './renderSetSymbol.js';
import { wideSymbol } from './setSymbol.fixture.js';

function parse(markup) {
    return new DOMParser().parseFromString(markup, 'image/svg+xml').documentElement;
}

describe('renderSetSymbol', () => {
    it('renders SVG input without a namespace declaration', () => {
        const svg = parse(renderSetSymbol(
            '<svg viewBox="0 0 20 10"><path fill="black" d="M0 0h20v10H0z"/></svg>'
        ));
        expect(svg.querySelector('.set-symbol-outline')).toBeNull();
        expect(svg.querySelector('path').getAttribute('fill')).toContain('url(#');
        expect(svg.getAttribute('viewBox')).toBe('0 0 20 10');
        expect(svg.getAttribute('width')).toBe('20');
    });

    it('renders symbols containing elements without SVG style support', () => {
        const source = `<svg xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 20 10"><g xmlns="" fill="black" stroke="white">
            <path d="M0 0h20v10H0z"/></g></svg>`;
        const svg = parse(renderSetSymbol(source, 'rare'));
        const outlineGroup = svg.querySelector('.set-symbol-outline > g');
        const fillGroup = svg.querySelector('.set-symbol-fill > g');
        expect(outlineGroup.style).toBeUndefined();
        expect(outlineGroup.getAttribute('fill')).toBe('#000000');
        expect(outlineGroup.getAttribute('stroke')).toBe('#000000');
        expect(outlineGroup.getAttribute('stroke-width')).toBe('2');
        expect(fillGroup.getAttribute('fill')).toContain('url(#');
        expect(fillGroup.getAttribute('stroke')).toBe('none');
        expect(svg.getAttribute('viewBox')).toBe('-0.5 -0.5 21 11');
        expect(svg.getAttribute('width')).toBe('21');
    });

    it('draws an outside outline layer underneath the gradient fill layer', () => {
        const svg = parse(renderSetSymbol(wideSymbol, 'rare'));
        expect(svg.classList.contains('rarity-rare')).toBeTrue();
        expect(svg.querySelector('metadata')).toBeNull();

        const outline = svg.querySelector('.set-symbol-outline');
        const fill = svg.querySelector('.set-symbol-fill');
        expect(outline.nextElementSibling).toBe(fill);
        expect(outline.getAttribute('stroke-linejoin')).toBe('round');

        const outlineInner = outline.querySelector('g');
        expect(outlineInner.getAttribute('fill')).toBe('#000000');
        expect(outlineInner.getAttribute('stroke')).toBe('#000000');
        expect(outlineInner.getAttribute('stroke-width')).toBe('16');
        expect(outline.querySelectorAll('path')[1].getAttribute('fill')).toBe('none');
        expect(outline.querySelectorAll('path')[1].getAttribute('stroke')).toBe('none');

        const fillInner = fill.querySelector('g');
        expect(fillInner.getAttribute('fill')).toContain('url(#');
        expect(fillInner.getAttribute('stroke')).toBe('none');
        expect(fill.querySelectorAll('path')[1].getAttribute('fill')).toBe('none');
        expect(fill.querySelectorAll('path')[1].getAttribute('stroke')).toBe('none');

        expect(svg.querySelector('stop').getAttribute('stop-color')).toBe('#876c13');
        expect(svg.getAttribute('viewBox')).toBe('-4 -4 208 108');
        expect(svg.getAttribute('width')).toBe('208');
        expect(svg.getAttribute('height')).toBe('108');
    });

    it('keeps implicit default fills painted and masks unchanged', () => {
        const masked = `<svg xmlns="http://www.w3.org/2000/svg"><defs>
            <mask id="m"><path fill="white" d="M0 0h10v10z"/></mask></defs>
            <path mask="url(#m)" d="M0 0h10v10z"/></svg>`;
        const svg = parse(renderSetSymbol(masked));
        expect(svg.querySelector('.set-symbol-outline')).toBeNull();
        expect(svg.getAttribute('fill')).toContain('url(#');
        expect(svg.querySelector('mask path').getAttribute('fill')).toBe('white');
        const maskId = svg.querySelector('mask').id;
        expect(svg.querySelector('svg > path').getAttribute('mask'))
            .toBe(`url(#${maskId})`);
    });

    it('renders the inverted common variant with a light fill and dark outline', () => {
        const svg = parse(renderSetSymbol(wideSymbol, 'invertedCommon'));
        expect(svg.classList.contains('rarity-invertedCommon')).toBeTrue();
        expect(svg.querySelector('.set-symbol-outline > g').getAttribute('stroke'))
            .toBe('#000000');
        expect(svg.querySelector('stop').getAttribute('stop-color')).toBe('#ffffff');
    });

    it('isolates gradient IDs across rendered copies', () => {
        const common = parse(renderSetSymbol(wideSymbol));
        const rare = parse(renderSetSymbol(wideSymbol, 'rare'));
        const gradientId = rare.querySelector('linearGradient').id;
        expect(common.querySelector('linearGradient').id).not.toBe(gradientId);
        expect(rare.querySelector('.set-symbol-fill > g').getAttribute('fill'))
            .toBe(`url(#${gradientId})`);
    });

    it('handles inline paint and removes unsafe attributes', () => {
        const unsafe = `<svg xmlns="http://www.w3.org/2000/svg">
            <path style="fill:red;stroke:blue;stroke-width:3px;stroke-linejoin:miter"
                onclick="alert(1)"/></svg>`;
        const svg = parse(renderSetSymbol(unsafe, 'uncommon'));
        const outlinePath = svg.querySelector('.set-symbol-outline path');
        const fillPath = svg.querySelector('.set-symbol-fill path');
        expect(outlinePath.getAttribute('fill')).toBe('#000000');
        expect(outlinePath.getAttribute('stroke')).toBe('#000000');
        expect(outlinePath.getAttribute('stroke-width')).toBe('6px');
        expect(outlinePath.getAttribute('stroke-linejoin')).toBe('round');
        expect(outlinePath.style.strokeWidth).toBe('');
        expect(fillPath.getAttribute('fill')).toContain('url(#');
        expect(fillPath.getAttribute('stroke')).toBe('none');
        expect(fillPath.style.fill).toBe('');
        expect(fillPath.style.stroke).toBe('');
        expect(svg.querySelector('[onclick]')).toBeNull();
        expect(renderSetSymbol('')).toBe('');
    });

    it('colors masked symbols and filter outlines without duplicating layers', () => {
        const source = `<svg xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 100 100"><defs>
            <mask id="shape"><path fill="white" d="M20 20h60v60H20z"/></mask>
            <filter id="outline"><feFlood flood-color="white"/></filter></defs>
            <rect width="100" height="100" fill="black"
                mask="url(#shape)" filter="url(#outline)"/></svg>`;
        const svg = parse(renderSetSymbol(source, 'rare'));
        expect(svg.querySelector('.set-symbol-outline')).toBeNull();
        const gradient = svg.querySelector('linearGradient');
        expect(svg.querySelectorAll('linearGradient').length).toBe(1);
        expect(svg.querySelector('rect').getAttribute('fill'))
            .toBe(`url(#${gradient.id})`);
        expect(gradient.querySelector('stop').getAttribute('stop-color'))
            .toBe('#876c13');
        expect(svg.querySelector('feFlood').getAttribute('flood-color'))
            .toBe('#000000');
        expect(svg.querySelector('mask path').getAttribute('fill')).toBe('white');
        expect(svg.getAttribute('viewBox')).toBe('0 0 100 100');
    });

    it('keeps element IDs unique across outline and fill layers and shares defs', () => {
        const source = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
            <defs><clipPath id="clip"><rect width="100" height="100"/></clipPath></defs>
            <g id="geom" clip-path="url(#clip)" fill="black" stroke="white"
                stroke-width="6"><path id="blade" d="M10 10h80v80H10z"/></g></svg>`;
        const svg = parse(renderSetSymbol(source, 'mythic'));
        const ids = [...svg.querySelectorAll('[id]')].map(el => el.id);
        expect(new Set(ids).size).toBe(ids.length);
        expect(svg.querySelectorAll('clipPath').length).toBe(1);
        const clipId = svg.querySelector('clipPath').id;
        expect(svg.querySelector('.set-symbol-outline > g').getAttribute('clip-path'))
            .toBe(`url(#${clipId})`);
        expect(svg.querySelector('.set-symbol-fill > g').getAttribute('clip-path'))
            .toBe(`url(#${clipId})`);
    });

    it('handles stroke attributes defined on the root svg element', () => {
        const source = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"
            stroke="white" stroke-width="10" stroke-linejoin="miter">
            <path d="M20 20h60v60H20z"/></svg>`;
        const svg = parse(renderSetSymbol(source, 'rare'));
        const outline = svg.querySelector('.set-symbol-outline');
        const fill = svg.querySelector('.set-symbol-fill');
        expect(svg.hasAttribute('stroke')).toBeFalse();
        expect(outline.getAttribute('stroke')).toBe('#000000');
        expect(outline.getAttribute('stroke-width')).toBe('20');
        expect(outline.getAttribute('stroke-linejoin')).toBe('round');
        expect(outline.getAttribute('fill')).toBe('#000000');
        expect(fill.getAttribute('stroke')).toBe('none');
        expect(fill.getAttribute('fill')).toContain('url(#');
        expect(svg.getAttribute('viewBox')).toBe('-5 -5 110 110');
    });

    it('produces markup that survives DOMPurify SVG sanitization', () => {
        const markup = renderSetSymbol(wideSymbol, 'rare');
        const sanitized = DOMPurify.sanitize(markup, {
            USE_PROFILES: { svg: true, svgFilters: true }
        });
        const svg = parse(sanitized);
        expect(svg.querySelector('.set-symbol-outline > g').getAttribute('stroke-width'))
            .toBe('16');
        expect(svg.querySelector('.set-symbol-fill > g').getAttribute('stroke'))
            .toBe('none');
    });
});
