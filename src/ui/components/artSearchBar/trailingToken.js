const TRAILING_TOKEN = /(-?)(?:([a-z]+):)?"?([^"\s]*)$/i;

export function trailingToken(text) {
    const { index, 1: negation, 3: value } = TRAILING_TOKEN.exec(text);
    return { index, negation, value };
}

export function replaceTrailingToken(text, replacement) {
    const { index, negation } = trailingToken(text);
    return `${text.slice(0, index)}${negation}${replacement} `;
}
