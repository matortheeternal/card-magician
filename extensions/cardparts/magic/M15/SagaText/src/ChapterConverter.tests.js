import textToHTML from '../../Text/src/textToHTML.js';
import { ChapterConverter, parseChapters } from './ChapterConverter.js';

function convertSaga(rulesText) {
    return textToHTML(rulesText, {}, { structureConverters: [ChapterConverter] });
}

describe('Saga ChapterConverter', () => {
    cmTest.useGame('magic');

    it('groups continuation paragraphs into the preceding chapter', () => {
        const html = convertSaga([
            'I, II — First chapter.',
            '',
            'III — Destroy target creature.',
            '',
            'Return up to two target creature cards.'
        ].join('\n'));
        const doc = new DOMParser().parseFromString(html, 'text/html');
        const chapters = [...doc.body.querySelectorAll('.saga-chapter')];

        expect(chapters.length).toBe(2);
        expect(doc.body.querySelectorAll(':scope > p').length).toBe(0);

        const lastParagraphs = [...chapters[1].querySelectorAll('.chapter-content > p')]
            .map(p => p.textContent);
        expect(lastParagraphs).toEqual([
            'Destroy target creature.',
            'Return up to two target creature cards.'
        ]);
    });

    it('groups multiple continuation paragraphs and stops at the next chapter', () => {
        const html = convertSaga([
            'I — First line.',
            '',
            'First continuation.',
            '',
            'II — Second chapter.',
            '',
            'Second continuation A.',
            '',
            'Second continuation B.'
        ].join('\n'));
        const doc = new DOMParser().parseFromString(html, 'text/html');
        const chapters = [...doc.body.querySelectorAll('.saga-chapter')];

        expect(chapters.length).toBe(2);
        const firstParagraphs = [...chapters[0].querySelectorAll('.chapter-content > p')]
            .map(p => p.textContent);
        const secondParagraphs = [...chapters[1].querySelectorAll('.chapter-content > p')]
            .map(p => p.textContent);
        expect(firstParagraphs).toEqual(['First line.', 'First continuation.']);
        expect(secondParagraphs).toEqual([
            'Second chapter.',
            'Second continuation A.',
            'Second continuation B.'
        ]);
    });

    it('parses chapter numbers across multi-paragraph chapters', () => {
        const parsed = parseChapters([
            'I, II — First.',
            '',
            'Continuation.',
            '',
            'III — Third.'
        ].join('\n'));
        expect(parsed).toEqual(['I', 'II', 'III']);
    });
});
