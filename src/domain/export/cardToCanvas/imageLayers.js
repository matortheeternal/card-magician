import CssValueParser from './CssValueParser.js';

const URL_FUNCTION_PATTERN = /^url\(/i;
const ZERO_LENGTH_PATTERN = /^[+-]?0(?:\.0+)?$/;
const CSS_ESCAPE_PATTERN = /\\(.)/g;

function splitCssValue(css, isSeparator) {
    return new CssValueParser(css, isSeparator).parse();
}

export function splitCssList(css) {
    return splitCssValue(css || '', char => char === ',');
}

function splitCssTokens(css) {
    return splitCssValue(css || '', char => /\s/.test(char));
}

export function extractImageUrl(css) {
    css = css.trim();
    const match = css.match(URL_FUNCTION_PATTERN);
    if (!match || !css.endsWith(')')) return;

    let url = css.slice(match[0].length, -1).trim();
    if (url[0] === '"' || url[0] === '\'') {
        if (!url.endsWith(url[0])) return;
        url = url.slice(1, -1).replace(CSS_ESCAPE_PATTERN, '$1');
    }
    return url;
}

export function getLayerValue(values, index, defaultValue) {
    return values.length ? values[index % values.length] : defaultValue;
}

function parseLength(str, parentDimension) {
    str = str.trim();
    if (ZERO_LENGTH_PATTERN.test(str)) return 0;
    if (str.endsWith('px')) return parseFloat(str);
    if (str.endsWith('%'))
        return parseFloat(str) * parentDimension / 100;

    const number = '([+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+))';
    const calc = str.match(new RegExp(
        `^calc\\(\\s*${number}(px|%)\\s*([+-])\\s*${number}(px|%)\\s*\\)$`,
        'i'
    ));
    if (!calc) throw new Error(`unrecognized expression ${str}`);

    const first = parseLength(calc[1] + calc[2], parentDimension);
    const second = parseLength(calc[4] + calc[5], parentDimension);
    return calc[3] === '+' ? first + second : first - second;
}

function resolveDimension(value, parentDimension) {
    if (value === 'auto') return null;
    return parseLength(value, parentDimension);
}

function getLayerSize(img, rect, size) {
    const [width = 'auto', height = 'auto'] = splitCssTokens(size);
    if (width === 'auto' && height === 'auto')
        return { width: img.width, height: img.height };

    const resolvedWidth = resolveDimension(width, rect.width);
    const resolvedHeight = resolveDimension(height, rect.height);

    return {
        width: resolvedWidth ?? resolvedHeight * img.width / img.height,
        height: resolvedHeight ?? resolvedWidth * img.height / img.width
    };
}

const borderWidthKeys = [
    'borderLeftWidth', 'borderRightWidth',
    'borderTopWidth', 'borderBottomWidth'
];

const paddingKeys = [
    'paddingLeft', 'paddingRight',
    'paddingTop', 'paddingBottom'
];

export function parseStylesToFloat(style, keys) {
    return keys.reduce((obj, key) => {
        obj[key] = parseFloat(style[key]);
        return obj;
    }, {});
}

export function getOriginRect(rect, style, origin) {
    if (origin === 'border-box') return rect;
    const border = parseStylesToFloat(style, borderWidthKeys);
    if (origin === 'padding-box') {
        return new DOMRect(
            rect.x + border.borderLeftWidth,
            rect.y + border.borderTopWidth,
            rect.width - border.borderLeftWidth - border.borderRightWidth,
            rect.height - border.borderTopWidth - border.borderBottomWidth
        );
    }
    const padding = parseStylesToFloat(style, paddingKeys);
    return new DOMRect(
        rect.x + padding.paddingLeft + border.borderLeftWidth,
        rect.y + padding.paddingTop + border.borderTopWidth,
        rect.width - padding.paddingLeft - padding.paddingRight
            - border.borderLeftWidth - border.borderRightWidth,
        rect.height - padding.paddingTop - padding.paddingBottom
            - border.borderTopWidth - border.borderBottomWidth
    );
}

function normalizePositionToken(token) {
    token = token.trim();
    if (token === 'left' || token === 'top') return '0%';
    if (token === 'center') return '50%';
    if (token === 'right' || token === 'bottom') return '100%';
    return token;
}

function parsePositionValue(token, areaSize, imageSize) {
    token = normalizePositionToken(token);
    return parseLength(token, areaSize - imageSize);
}

function getLayerPosition(rootRect, originRect, imgSize, position) {
    const [xToken = '0%', yToken = '0%'] = splitCssTokens(position);
    const offsetX = parsePositionValue(xToken, originRect.width, imgSize.width);
    const offsetY = parsePositionValue(yToken, originRect.height, imgSize.height);

    const x = originRect.left - rootRect.left + offsetX;
    const y = originRect.top - rootRect.top + offsetY;

    return { x, y };
}

export function placeImageLayer(img, originRect, rootRect, layer) {
    const size = getLayerSize(img, originRect, layer.size);
    const { x, y } = getLayerPosition(rootRect, originRect, size, layer.position);
    return { x, y, width: size.width, height: size.height };
}
