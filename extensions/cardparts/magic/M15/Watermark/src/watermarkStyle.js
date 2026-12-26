// Chooses the color a watermark is tinted with: its style (dark, normal or
// light) and its color key, so that it stands out from the text box it is drawn on.
// Values are 'auto' or '<style>/<color>', where an 'auto' color means the
// card's own colors.
//
// The normal colors are made for the light text boxes of standard
// frames, where they come out darker than the box. Other text boxes need a
// darker tint (back faces, devoid and clear frames, colorless and black land
// text boxes) or a lighter one (inverted frames). The choices below were
// measured from the frame images: each gives a watermark at least about 10
// points of CIE lightness from its text box.

import { symbolColors } from '../../FaceSymbol/src/symbolColors.js';
import spotlightColor from './spotlightColor.js';
import { DARK, LIGHT, NORMAL } from './styleIds.js';
import { hasLandColors, watermarkColors } from './watermarkColors.js';

export { DARK, LIGHT, NORMAL };

const L = localize('module-M15-watermark');
const AUTO = 'auto';

const FRAME_STYLES = {
    inverted: LIGHT,
    devoid: DARK,
    clear: DARK
};

// Classic text boxes differ by color, so each color has its own choice.
// Colors not listed keep the normal style.
const CLASSIC_STYLES = {
    classic: {
        a: DARK, b: DARK, bl: LIGHT, c: DARK, cl: DARK, g: LIGHT, gl: DARK,
        m: LIGHT, ul: DARK, w: DARK, wl: DARK
    },
    shifted: {
        a: DARK, b: DARK, bl: LIGHT, c: LIGHT, cl: DARK, g: LIGHT, gl: DARK,
        ml: LIGHT, u: DARK, ul: DARK, w: DARK, wl: DARK
    }
};

// Text boxes of M15 standard and face-symbol frames that the normal
// colors match.
const DARK_M15_COLORS = new Set(['c']);
const DARK_STANDARD_COLORS = new Set(['bl']);

/**
 * The color key of a watermark with a single color, including its
 * land suffix, or null for a hybrid watermark, which blends two colors.
 *
 * @param {CardFace} card
 * @returns {string|null}
 */
export function watermarkColorKey(card) {
    const isTwoColor = card.colorIdentity?.colors?.length === 2
        && !card.colorIdentity?.hasAnyColorSource?.();
    if (isTwoColor) return null;
    const key = card.getCardColorKey?.() || 'c';
    return hasLandColors(card) ? `${key}l` : key;
}

/**
 * The watermark style that keeps a card face's watermark visible on its text
 * box, from the face's frame, side and colors.
 *
 * @param {CardFace} card - The card face, with automatic options resolved.
 * @returns {'dark'|'normal'|'light'}
 */
export function computeWatermarkStyle(card) {
    const frameStyle = FRAME_STYLES[card.frame];
    if (frameStyle) return frameStyle;
    const key = watermarkColorKey(card);
    const classicStyles = CLASSIC_STYLES[card.frame];
    if (classicStyles) return classicStyles[key] ?? NORMAL;
    return m15Style(card, key);
}

function m15Style(card, key) {
    if (card.isBackDFC?.()) return DARK;
    if (DARK_M15_COLORS.has(key)) return DARK;
    const standardFrame = !card.isDFC?.() && !card.hasFaceSymbol?.();
    if (standardFrame && DARK_STANDARD_COLORS.has(key)) return DARK;
    return NORMAL;
}

/**
 * The watermark style and color key a resolved watermark style value asks
 * for. A null color means the card's own colors.
 *
 * @param {string} [value] - A resolved value, like 'dark/auto' or 'light/blue'.
 * @returns {{style: string, color: string|null}}
 */
export function parseWatermarkStyle(value) {
    const [style, colorId] = (value ?? '').split('/');
    const color = symbolColors.find(option => option.id === colorId)?.c ?? null;
    return { style: [DARK, LIGHT].includes(style) ? style : NORMAL, color };
}

const cardSwatch = style => card => watermarkColors(card).map(
    color => spotlightColor(color, { land: hasLandColors(card), style })
);

const styleGroup = (style, name) => ({
    id: style,
    name,
    items: [
        { id: `${style}/${AUTO}`, name: L`Auto`, swatchColor: cardSwatch(style) },
        ...symbolColors.map(({ id, c }) => ({
            id: `${style}/${id}`,
            name: id.toTitleCase(),
            swatchColor: spotlightColor(c, { style })
        }))
    ]
});

export function watermarkStyleOption() {
    return {
        id: 'watermarkStyle',
        type: 'nested-menu',
        label: L`Watermark Style`,
        options: [
            {
                id: AUTO,
                name: L`Auto`,
                compute: card => `${computeWatermarkStyle(card)}/${AUTO}`
            },
            styleGroup(DARK, L`Dark`),
            styleGroup(NORMAL, L`Normal`),
            styleGroup(LIGHT, L`Light`)
        ]
    };
}
