const XML_SPECIAL = /[&<>"]/g;
const XML_ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const LETTER_SCALE = 0.62;

function escapeXml(text) {
    return text.replace(XML_SPECIAL, char => XML_ENTITIES[char]);
}

export class ImageGlyph {
    constructor(url, scale = 1) {
        this.url = url;
        this.scale = scale;
    }

    markup({ x, y, size }) {
        const inner = size * this.scale;
        const offset = (size - inner) / 2;
        return `<image href="${escapeXml(this.url)}" `
            + `x="${x + offset}" y="${y + offset}" width="${inner}" height="${inner}"/>`;
    }
}

export class LetterGlyph {
    constructor(letter) {
        this.letter = letter;
    }

    markup({ x, y, size }) {
        const center = size / 2;
        return `<text x="${x + center}" y="${y + center}" `
            + `font-size="${size * LETTER_SCALE}" font-family="serif" font-weight="bold" `
            + 'text-anchor="middle" '
            + `dominant-baseline="central">${escapeXml(this.letter)}</text>`;
    }
}
