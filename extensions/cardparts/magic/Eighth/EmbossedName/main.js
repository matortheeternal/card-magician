import NameModule from '../../M15/Name/main.js';
import { BASE_GLYPH_HEIGHT, GLYPH_MAP } from './src/glyphMap.js';

export default class EmbossedNameModule extends NameModule {
    bind(card, watch) {
        watch(card, 'name', () => this.requestRender({ render: '*' }));
    }

    renderGlyph(char) {
        if (char === ' ')
            return '<span class="embossed-space"></span>';
        const entry = GLYPH_MAP[char.toUpperCase()];
        if (!entry)
            return `<span class="embossed-fallback">${this.escapeHTML(char)}</span>`;
        const [file, width, height] = entry;
        const src = this.resolveAsset(file);
        const className = height > BASE_GLYPH_HEIGHT
            ? 'embossed-glyph embossed-glyph-tall'
            : 'embossed-glyph';
        const alt = this.escapeHTML(char);
        const attrs = `class="${className}" src="${src}" width="${width}" `
            + `height="${height}" alt="${alt}"`;
        return `<img ${attrs}>`;
    }

    renderGlyphs(text) {
        return Array.from(text, char => this.renderGlyph(char)).join('');
    }

    render(card) {
        const name = activeGame.typographicQuotes(card.name || '');
        const glyphs = this.renderGlyphs(name);
        return `<auto-fit-line class="embossed-line">${glyphs}</auto-fit-line>`;
    }

    renderEmblemTitle() {
        return `<span class="embossed-line">${this.renderGlyphs('Emblem')}</span>`;
    }
}
