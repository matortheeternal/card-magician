import { displayName, displayText } from './creditText.js';

const L = localize('art-credits');
const DEVIANTART_NAME = /^(.+)_by_([a-z0-9_]+?)_d([0-9a-z]{5,8})(?:-[\w-]+)?$/i;
const SLUG_NAME = /^[a-z][a-z0-9]*(?:-[a-z0-9]+){2,}$/;
const TITLE_ARTIST_NAME = /^(.+?)\s*-\s*(.+)$/;
const CASED_OR_SPACED = /[\p{Lu}\s]/u;
const HEX_ID = /^[0-9a-f]{6,}$/i;
const UNDERSCORES = /_/g;
const DEFAULT_ARTIST_WORDS = 2;

function deviationUrl(id) {
    return `https://www.deviantart.com/deviation/${parseInt(id, 36)}`;
}

function matchDeviantArt({ stem }) {
    const match = DEVIANTART_NAME.exec(stem);
    if (!match) return null;
    const [, title, handle, id] = match;
    return {
        title: displayText(title),
        artist: handle.replace(UNDERSCORES, '-'),
        platform: 'DeviantArt',
        sourceUrl: deviationUrl(id)
    };
}

function slugArtist(words, knownArtists) {
    const known = knownArtists.leadingName(words);
    if (known) return known;
    const count = DEFAULT_ARTIST_WORDS;
    return { name: displayText(words.slice(0, count).join(' ')), count };
}

function matchArtStation({ stem }, { knownArtists }) {
    if (!SLUG_NAME.test(stem)) return null;
    const words = stem.split('-');
    const { name, count } = slugArtist(words, knownArtists);
    return {
        title: displayText(words.slice(count).join(' ')),
        artist: name,
        platform: 'ArtStation'
    };
}

function matchTitleArtist({ stem }) {
    if (!CASED_OR_SPACED.test(stem)) return null;
    const match = TITLE_ARTIST_NAME.exec(stem);
    if (!match || HEX_ID.test(match[1])) return null;
    return { title: displayText(match[1]), artist: displayName(match[2]) };
}

function matchKnownArtist({ stem }, { knownArtists }) {
    const artist = knownArtists.findIn(stem);
    return artist ? { artist } : null;
}

function matchImage(asset, { imageMatches }) {
    const art = imageMatches?.get(asset.id);
    if (!art) return null;
    const { title, artist, platform, url } = art;
    return { title, artist, platform, sourceUrl: url };
}

export function getBuiltInCreditRules() {
    return [{
        id: 'deviantart',
        name: L`DeviantArt downloads`,
        example: 'title_by_artist_d1a2b3c-pre.jpg',
        match: matchDeviantArt
    }, {
        id: 'title-artist',
        name: L`Title, then artist`,
        example: 'Title - Artist.jpg, TitleWords-ArtistName.png',
        match: matchTitleArtist
    }, {
        id: 'aether-index',
        name: L`Same image on aether-index`,
        example: L`Recognizes the picture itself, whatever the file is called`,
        usesImageMatches: true,
        mustAgreeOnArtist: true,
        match: matchImage
    }, {
        id: 'known-artists',
        name: L`Artists already in your library`,
        example: L`Any file name that contains an artist's name`,
        match: matchKnownArtist
    }, {
        id: 'artstation',
        name: L`ArtStation downloads`,
        example: 'artist-name-artwork-title.jpg',
        match: matchArtStation
    }];
}
