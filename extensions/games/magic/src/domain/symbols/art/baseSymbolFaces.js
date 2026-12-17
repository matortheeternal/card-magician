import { ImageGlyph } from './glyphs.js';

const baseColors = {
    W: '#fffcd6',
    U: '#aae0fa',
    B: '#bbbbbb',
    R: '#f9a990',
    G: '#9bd3ae',
    C: '#cbc6c1'
};

export const COLORLESS = baseColors.C;

export default class BaseSymbolFaces {
    #colors = new Map();

    static async load(loadAsset) {
        const faces = new this();
        const glyph = async name =>
            new ImageGlyph(await loadAsset(`symbols/glyphs/${name}.webp`));
        for (const [id, color] of Object.entries(baseColors))
            faces.#colors.set(id, { color, glyph: await glyph(id.toLowerCase()) });
        faces.generic = { color: COLORLESS, glyph: await glyph('2') };
        faces.phyrexianGlyph = await glyph('h');
        return faces;
    }

    color(id) {
        return this.#colors.get(id);
    }

    get colorless() {
        return this.#colors.get('C');
    }
}
