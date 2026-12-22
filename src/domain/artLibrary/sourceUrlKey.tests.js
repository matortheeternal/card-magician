import { sourceUrlKey } from './sourceUrlKey.js';

describe('Art source URL keys', () => {
    it('ignores the protocol, www, trailing slashes, queries, and host case', () => {
        const key = 'artstation.com/artwork/obLq1k';
        expect(sourceUrlKey('https://www.artstation.com/artwork/obLq1k')).toBe(key);
        expect(sourceUrlKey('http://ArtStation.com/artwork/obLq1k/?ref=x#top')).toBe(key);
    });

    it('keeps path case, which identifies posts on some sites', () => {
        expect(sourceUrlKey('https://artstation.com/artwork/OBLQ1K'))
            .not.toBe(sourceUrlKey('https://artstation.com/artwork/obLq1k'));
    });

    it('returns null for text that is not a URL', () => {
        expect(sourceUrlKey('my sketchbook')).toBeNull();
    });
});
