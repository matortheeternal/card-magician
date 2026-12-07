import { markParagraphBreaks } from './rulesParagraphs.js';

describe('Rules text paragraph spacing helpers', () => {
    it('wraps single paragraph breaks while preserving textContent', () => {
        const editor = document.createElement('div');
        editor.innerHTML = '<span class="hljs-keyword">Flying</span>\n'
            + 'Whenever ~ attacks, draw a card.';
        markParagraphBreaks(editor);
        expect(editor.textContent).toBe('Flying\nWhenever ~ attacks, draw a card.');
        const breaks = editor.querySelectorAll('.cm-paragraph-break');
        expect(breaks.length).toBe(1);
        expect(breaks[0].textContent).toBe('\n');
    });

    it('wraps a trailing newline after a non-empty paragraph', () => {
        const editor = document.createElement('div');
        editor.textContent = 'Flying\n';
        markParagraphBreaks(editor);
        expect(editor.textContent).toBe('Flying\n');
        expect(editor.querySelectorAll('.cm-paragraph-break').length).toBe(1);
    });

    it('skips leading and consecutive newlines even across span boundaries', () => {
        const editor = document.createElement('div');
        editor.innerHTML = '\n<span>Flying\n</span><span>\nVigilance</span>';
        markParagraphBreaks(editor);
        expect(editor.textContent).toBe('\nFlying\n\nVigilance');
        expect(editor.querySelectorAll('.cm-paragraph-break').length).toBe(0);
    });

    it('wraps single newlines inside multiline highlight spans', () => {
        const editor = document.createElement('div');
        editor.innerHTML = '<span class="hljs-comment">'
            + '(First line.\nSecond line.)</span>';
        markParagraphBreaks(editor);
        expect(editor.textContent).toBe('(First line.\nSecond line.)');
        expect(editor.querySelectorAll('.hljs-comment .cm-paragraph-break').length)
            .toBe(1);
    });
});
