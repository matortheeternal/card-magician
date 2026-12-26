// The icons in front of menu items: an option's image, or a square swatch of
// its color.

const HEX_COLOR = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

function swatchColor(option) {
    return HEX_COLOR.test(option?.swatchColor ?? '') ? option.swatchColor : null;
}

/**
 * Whether an option, or any option in its submenu, shows an icon.
 *
 * @param {Object} option
 * @returns {boolean}
 */
export function hasMenuIcon(option) {
    if (option.imageUrl || swatchColor(option)) return true;
    return Boolean(option.items?.some(hasMenuIcon));
}

/**
 * The prefix icon HTML of an option: its image (imageUrl), a swatch of its
 * color (swatchColor, a hex color), or nothing.
 *
 * @param {Object} [option]
 * @returns {string}
 */
export function menuPrefixIcon(option) {
    if (option?.imageUrl)
        return `<img class="icon" data-slot="prefix" src="${option.imageUrl}" />`;
    const color = swatchColor(option);
    if (!color) return '';
    return `<span class="icon swatch" data-slot="prefix" `
        + `style="background: ${color}"></span>`;
}
