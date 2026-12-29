import ArtAsset from './ArtAsset.js';
import LibraryRoot from './LibraryRoot.js';
import { parseArtQuery, toggleQueryTerm } from './artQuery.js';

const root = new LibraryRoot({ path: '/home/user/Art' });

function asset(path, data = {}) {
    const result = new ArtAsset({ rootId: root.id, path, ...data });
    result.root = root;
    return result;
}

const elf = asset('Forests/elf.jpg', {
    artist: 'Jane Doe', tags: ['elf', 'green'], hash: 'elf-hash'
});
const dragon = asset('Mountains/dragon.png', { platform: 'ArtStation', tags: ['red'] });
const sketch = asset('sketch.webp');
const all = [elf, dragon, sketch];

function search(text) {
    const query = parseArtQuery(text);
    return all.filter(query.matches);
}

describe('Art library query', () => {
    it('matches everything when empty', () => {
        expect(parseArtQuery('  ').isEmpty).toBeTrue();
        expect(search('')).toEqual(all);
    });

    it('matches plain words against names, folders, credits, and tags', () => {
        expect(search('dragon')).toEqual([dragon]);
        expect(search('forests')).toEqual([elf]);
        expect(search('jane')).toEqual([elf]);
        expect(search('GREEN')).toEqual([elf]);
    });

    it('requires every term to match', () => {
        expect(search('elf jane')).toEqual([elf]);
        expect(search('elf dragon')).toEqual([]);
    });

    it('filters by tag, artist, platform, and folder', () => {
        expect(search('t:red')).toEqual([dragon]);
        expect(search('t:re')).toEqual([]);
        expect(search('a:"jane doe"')).toEqual([elf]);
        expect(search('p:artstation')).toEqual([dragon]);
        expect(search('in:Art/Forests')).toEqual([elf]);
    });

    it('filters by flags and negates terms', () => {
        expect(search('is:untagged')).toEqual([sketch]);
        expect(search('is:uncredited')).toEqual([dragon, sketch]);
        expect(search('-is:untagged -t:red')).toEqual([elf]);
        expect(search('is:unknown')).toEqual([]);
    });

    it('knows when it chooses its own folder', () => {
        const chooses = text => parseArtQuery(text).choosesFolder;
        expect(chooses('elf in:Art')).toBeTrue();
        expect(chooses('IN:*')).toBeTrue();
        expect(chooses('elf t:in')).toBeFalse();
        expect(chooses('-in:Art/Forests')).toBeFalse();
    });

    it('chooses the inbox as its folder', () => {
        const query = parseArtQuery('elf is:inbox');
        expect(query.choosesFolder).toBeTrue();
        expect(query.selectsInbox).toBeTrue();
        expect(parseArtQuery('-is:inbox').selectsInbox).toBeFalse();
        const arrival = asset('new.png');
        arrival.root = { name: 'Inbox', isInbox: true };
        expect(parseArtQuery('is:inbox').matches(arrival)).toBeTrue();
        expect(all.filter(parseArtQuery('is:inbox').matches)).toEqual([]);
    });

    it('matches every folder with a star', () => {
        expect(search('in:*')).toEqual(all);
        expect(search('in:* t:red')).toEqual([dragon]);
    });

    it('treats unknown keys as plain text', () => {
        const link = asset('link.jpg', { sourceUrl: '', title: 'see https:example' });
        const query = parseArtQuery('https:example');
        expect(query.matches(link)).toBeTrue();
    });

    it('filters by use in the open project', () => {
        const usage = new Map([['elf-hash', 2]]);
        const filter = text => all.filter(parseArtQuery(text, { usage }).matches);
        expect(filter('is:used')).toEqual([elf]);
        expect(filter('is:unused')).toEqual([dragon, sketch]);
        expect(search('is:used')).toEqual([]);
    });

    it('adds a term that is not in the query', () => {
        expect(toggleQueryTerm('', 't:red')).toBe('t:red');
        expect(toggleQueryTerm('t:red', 't:creature')).toBe('t:red t:creature');
    });

    it('removes a term that is already in the query', () => {
        expect(toggleQueryTerm('t:red  t:creature', 't:red')).toBe('t:creature');
        expect(toggleQueryTerm('elf T:"big cat"', 't:"big cat"')).toBe('elf');
    });
});
