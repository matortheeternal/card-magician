// The flat colors watermarks are tinted with. assets/spotlightColors.json has
// one for each color key, with an 'l' suffix for lands. Custom colors take
// their own color at the brightness of their recolor base, and the dark and
// light watermark styles shade the color toward black or white.
import SPOTLIGHT_COLORS from '../assets/spotlightColors.json' with { type: 'json' };
import { DARK, LIGHT } from './styleIds.js';

const COLORLESS_KEY = 'c';
const MAX_CHANNEL = 255;
const DARK_SHADE = 0.35;
const LIGHT_TINT = 0.5;

const STYLE_SHADES = {
    [DARK]: channel => channel * (1 - DARK_SHADE),
    [LIGHT]: channel => channel + (MAX_CHANNEL - channel) * LIGHT_TINT
};

function parseHex(hex) {
    return [1, 3, 5].map(start => parseInt(hex.slice(start, start + 2), 16));
}

function hexChannel(channel) {
    return Math.round(channel).toString(16).padStart(2, '0');
}

function toHex(rgb) {
    return `#${rgb.map(hexChannel).join('')}`;
}

// The brightness colorize() gives a recolored pixel, from 0 to 1.
function brightness([r, g, b]) {
    return (0.299 * r + 0.587 * g + 0.114 * b) / MAX_CHANNEL;
}

function customColor(colors, custom, landSuffix) {
    const base = colors[`${custom.recolorBase}${landSuffix}`];
    const shade = base ? brightness(parseHex(base)) : 1;
    return parseHex(custom.color).map(channel => channel * shade);
}

function baseColor(colors, key, landSuffix) {
    const listed = colors[`${key}${landSuffix}`];
    if (listed) return parseHex(listed);
    const custom = activeGame.customManaSymbols?.customColor(key);
    if (custom) return customColor(colors, custom, landSuffix);
    return parseHex(colors[`${COLORLESS_KEY}${landSuffix}`]);
}

/**
 * The hex color a watermark of a color key is tinted with.
 *
 * @param {string} key - The color key, like 'w' or a custom color's key.
 * @param {{land?: boolean, style?: string}} [options] - Whether the card is a
 *     land, and the watermark style: 'dark', 'normal' or 'light'.
 * @param {Object<string, string>} [colors] - Hex colors by color key.
 * @returns {string}
 */
export default function spotlightColor(key, options = {}, colors = SPOTLIGHT_COLORS) {
    const { land, style } = options;
    const color = baseColor(colors, key, land ? 'l' : '');
    const shade = STYLE_SHADES[style];
    return toHex(shade ? color.map(shade) : color);
}
