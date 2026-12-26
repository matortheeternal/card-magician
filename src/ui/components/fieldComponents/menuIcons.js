import { findChoice } from '../../../domain/card/autoChoices.js';

// The icons in front of menu items: an option's image, or a square swatch of
// its color.

const HEX_COLOR = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

function readSwatchColors({ swatchColor }, face) {
    if (typeof swatchColor !== 'function') return swatchColor;
    return face ? swatchColor(face) : null;
}

function swatchColors(option, face) {
    return [readSwatchColors(option, face)].flat()
        .filter(color => HEX_COLOR.test(color ?? ''));
}

function swatchBackground([color, secondColor]) {
    if (!secondColor) return color;
    return `linear-gradient(90deg, ${color} 50%, ${secondColor} 50%)`;
}

function hasComputedIcon(option) {
    return Boolean(option.compute) || typeof option.swatchColor === 'function';
}

/**
 * Whether an option, or any option in its submenu, shows an icon.
 *
 * @param {Object} option
 * @returns {boolean}
 */
export function hasMenuIcon(option) {
    if (option.imageUrl || typeof option.swatchColor === 'function') return true;
    if (swatchColors(option).length) return true;
    return Boolean(option.items?.some(hasMenuIcon));
}

/**
 * The option whose icon stands for an option: the choice it computes for the
 * card face, or the option itself when it computes none.
 *
 * @param {Object} option
 * @param {Array<Object>} options - Every option of the field.
 * @param {Object} [face] - The card face, with automatic options resolved.
 * @returns {Object}
 */
export function resolveIconOption(option, options, face) {
    if (!face || !option.compute) return option;
    return findChoice(options, option.compute(face)) ?? option;
}

/**
 * The prefix icon HTML of an option: its image (imageUrl), a swatch of its
 * color (swatchColor), or nothing. A swatch color is a hex color, a pair of
 * them, or a function that returns either for the card face.
 *
 * @param {Object} [option]
 * @param {Object} [face] - The card face, with automatic options resolved.
 * @returns {string}
 */
export function menuPrefixIcon(option, face) {
    if (!option) return '';
    if (option.imageUrl)
        return `<img class="icon" data-slot="prefix" src="${option.imageUrl}" />`;
    const colors = swatchColors(option, face);
    if (!colors.length) return '';
    return `<span class="icon swatch" data-slot="prefix" `
        + `style="background: ${swatchBackground(colors)}"></span>`;
}

/**
 * The icons of every option that depends on the card face, for comparing
 * whether a change to the face altered any of them.
 *
 * @param {Array<Object>} options
 * @param {Object} [face] - The card face, with automatic options resolved.
 * @returns {string}
 */
export function computedMenuIcons(options, face) {
    return options.flatMap(option => [option, ...option.items ?? []])
        .filter(hasComputedIcon)
        .map(option => menuPrefixIcon(resolveIconOption(option, options, face), face))
        .join('\n');
}
