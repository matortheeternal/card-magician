import { convertQuotesWithState, typographicQuotes } from './typographicQuotes.js';

describe('typographicQuotes', () => {
    it('converts apostrophes and possessives to right single quotes', () => {
        expect(typographicQuotes('doesn\'t')).toBe('doesn’t');
        expect(typographicQuotes('Urza\'s Folly')).toBe('Urza’s Folly');
        expect(typographicQuotes('players\' hands')).toBe('players’ hands');
    });

    it('opens quotes at start, after whitespace, brackets, dashes, and “', () => {
        expect(typographicQuotes('\'start\' and "double"')).toBe('‘start’ and “double”');
        expect(typographicQuotes('("paren") [\'bracket\']')).toBe(
            '(“paren”) [‘bracket’]'
        );
        expect(typographicQuotes('—"em" –\'en\'')).toBe('—“em” –‘en’');
        expect(typographicQuotes('"\'nested\'"')).toBe('“‘nested’”');
        expect(typographicQuotes('“\'nested\'”')).toBe('“‘nested’”');
    });

    it('preserves already-curly quotes and handles empty input', () => {
        expect(typographicQuotes('“Already ‘curly’—and ’tis.”')).toBe(
            '“Already ‘curly’—and ’tis.”'
        );
        expect(typographicQuotes('')).toBe('');
        expect(typographicQuotes(null)).toBe('');
    });

    it('tracks previous character across sequential chunks', () => {
        const first = convertQuotesWithState('He said ');
        expect(first).toEqual({ text: 'He said ', prevChar: ' ' });
        const second = convertQuotesWithState('"hello"', first.prevChar);
        expect(second).toEqual({ text: '“hello”', prevChar: '”' });
    });
});
