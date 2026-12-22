import ArtAsset from '../ArtAsset.js';
import CreditRuleSet from './CreditRuleSet.js';
import KnownArtists from './KnownArtists.js';
import { findCredits } from './findCredits.js';

function asset(filename, data = {}) {
    return new ArtAsset({ path: `downloads/${filename}`, rootId: 'root', ...data });
}

function creditsFor(filename, { rules, knownArtists = [], data } = {}) {
    const ruleSet = rules ?? new CreditRuleSet();
    const context = { knownArtists: new KnownArtists(knownArtists) };
    const assets = [asset(filename, data)];
    const [proposal] = findCredits(assets, ruleSet.enabledRules, context);
    return proposal?.credits ?? null;
}

describe('Finding art credits', () => {
    it('reads DeviantArt download names', () => {
        expect(creditsFor('acid_bath_by_bonehed_art_dfddpxe-pre.jpg')).toEqual({
            title: 'Acid Bath',
            artist: 'bonehed-art',
            platform: 'DeviantArt',
            sourceUrl: 'https://www.deviantart.com/deviation/929467778'
        });
        expect(creditsFor('Hill Tyrant_by_ornicar_d39wbmh-fullview.jpg').title)
            .toBe('Hill Tyrant');
    });

    it('splits ArtStation download names at a known artist', () => {
        const filename = 'guillem-h-pongiluppi-the-footfalls-within.jpg';
        expect(creditsFor(filename)).toEqual({
            title: 'Pongiluppi The Footfalls Within',
            artist: 'Guillem H',
            platform: 'ArtStation'
        });
        const knownArtists = ['Guillem H. Pongiluppi'];
        expect(creditsFor(filename, { knownArtists })).toEqual({
            title: 'The Footfalls Within',
            artist: 'Guillem H. Pongiluppi',
            platform: 'ArtStation'
        });
    });

    it('reads title and artist names', () => {
        expect(creditsFor('Spirit of Sacrilege-NikolayKurganov.jpeg')).toEqual({
            title: 'Spirit of Sacrilege', artist: 'Nikolay Kurganov'
        });
        expect(creditsFor('demon of dejection - tyler walpole.png')).toEqual({
            title: 'Demon Of Dejection', artist: 'Tyler Walpole'
        });
        expect(creditsFor('Party Ritualist-StrangeHouse2.webp').artist)
            .toBe('Strange House');
    });

    it('finds artists already in the library anywhere in a name', () => {
        expect(creditsFor('forest dylan cole.jpg', { knownArtists: ['Dylan Cole'] }))
            .toEqual({ artist: 'Dylan Cole' });
    });

    it('ignores names it cannot read', () => {
        expect(creditsFor('770ddfdcdc5c29f16c9e809ca9f1026f.jpg')).toBeNull();
        expect(creditsFor('621597467_18093217937477902_2982259_n.jpg')).toBeNull();
        expect(creditsFor('333937cf-7675-4214-98af_Paraceratherium.jpg')).toBeNull();
    });

    it('keeps existing credits unless asked to replace them', () => {
        const filename = 'Knight Arbiter-WalterQuinar.jpeg';
        const data = { artist: 'Walter Q.' };
        expect(creditsFor(filename, { data })).toEqual({ title: 'Knight Arbiter' });
        const rules = new CreditRuleSet();
        const context = { knownArtists: new KnownArtists(), overwrite: true };
        const assets = [asset(filename, data)];
        const [proposal] = findCredits(assets, rules.enabledRules, context);
        expect(proposal.credits.artist).toBe('Walter Quinar');
    });

    it('puts credits chosen by hand before every rule', () => {
        const island = asset('island Timothy Rodriguez.jpg');
        const rules = new CreditRuleSet().enabledRules;
        const manual = new Map([[island.id, { artist: 'Timothy Rodriguez' }]]);
        const context = { knownArtists: new KnownArtists(), manual };
        const [proposal] = findCredits([island], rules, context);
        expect(proposal.credits).toEqual({ artist: 'Timothy Rodriguez' });
        expect(proposal.sources.artist.id).toBe('manual');
    });

    it('credits images that match an artwork on an art source', () => {
        const image = asset('621597467_18093217937477902_n.jpg');
        const art = {
            title: '', artist: 'mgonzalezart', platform: 'Instagram',
            url: 'https://www.instagram.com/mgonzalezart/p/CxZhTeQLODp/'
        };
        const context = {
            knownArtists: new KnownArtists(),
            imageMatches: new Map([[image.id, art]])
        };
        const rules = new CreditRuleSet().enabledRules;
        const [proposal] = findCredits([image], rules, context);
        expect(proposal.credits).toEqual({
            artist: 'mgonzalezart', platform: 'Instagram', sourceUrl: art.url
        });
    });

    it('ignores image matches credited to a different artist', () => {
        const image = asset('Centaur Communalist - Brian Valeza.jpg');
        const repost = {
            title: '', artist: 'fantasyworldart', platform: 'Instagram',
            url: 'https://www.instagram.com/fantasyworldart/p/B0WOmk7D1no/'
        };
        const context = {
            knownArtists: new KnownArtists(),
            imageMatches: new Map([[image.id, repost]])
        };
        const rules = new CreditRuleSet().enabledRules;
        const [proposal] = findCredits([image], rules, context);
        expect(proposal.credits).toEqual({
            title: 'Centaur Communalist', artist: 'Brian Valeza'
        });
    });

    it('uses the first enabled rule that finds each credit', () => {
        const rules = new CreditRuleSet();
        expect(rules.addPattern('{artist} - {title}')).toBeTrue();
        expect(creditsFor('Rod Mendez - Master of Gatherings.jpg', { rules }))
            .toEqual({ artist: 'Rod Mendez', title: 'Master of Gatherings' });
        rules.setEnabled('pattern:{artist} - {title}', false);
        expect(creditsFor('Rod Mendez - Master of Gatherings.jpg', { rules }))
            .toEqual({ title: 'Rod Mendez', artist: 'Master of Gatherings' });
    });
});

describe('Credit rule sets', () => {
    it('saves order, switches, and patterns', () => {
        const rules = new CreditRuleSet();
        rules.addPattern('{title}_{*}_{artist}');
        rules.move('artstation', -1);
        rules.setEnabled('title-artist', false);
        rules.addArtist('Dylan Cole');
        const restored = new CreditRuleSet(rules.save());
        expect(restored.entries.map(({ rule, enabled }) => [rule.id, enabled])).toEqual([
            ['pattern:{title}_{*}_{artist}', true],
            ['deviantart', true],
            ['title-artist', false],
            ['aether-index', true],
            ['artstation', true],
            ['known-artists', true]
        ]);
        expect(restored.artists).toEqual(['Dylan Cole']);
        restored.removePattern('pattern:{title}_{*}_{artist}');
        expect(restored.patterns).toEqual([]);
    });

    it('rejects patterns without a credit', () => {
        const rules = new CreditRuleSet();
        expect(rules.addPattern('just text')).toBeFalse();
        expect(rules.addPattern('{*}.jpg')).toBeFalse();
    });
});
