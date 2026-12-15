import { assignCardIds } from './cardIds.js';
import { advancedCostOf, manaValueOf, producedManaOf } from './manaFormat.js';
import CardsArtifact from './CardsArtifact.js';
import GameFileArtifact from './GameFileArtifact.js';
import TCGArenaExporter from '../main.js';

function createManaCost(text, cmc) {
    return {
        cmc,
        toString: () => text
    };
}

function createCard({ baseName, front, back, tags = [] }) {
    const card = {
        baseName,
        front,
        tags,
        resolve: () => ({
            baseName,
            front,
            ...(back ? { back } : {})
        })
    };
    if (back) card.back = back;
    return card;
}

function createProject(cards, imageExports = {}) {
    return {
        title: 'Test Expansion',
        setCode: 'TST',
        cards,
        getImageExport: (card, faceKey) => imageExports[`${card.baseName}:${faceKey}`]
    };
}

describe('TCGArenaExporter', () => {
    describe('assignCardIds', () => {
        it('creates stable slug IDs and disambiguates duplicates', () => {
            const first = { baseName: 'Swift Falcon' };
            const duplicate = { baseName: 'Swift Falcon' };
            const ids = assignCardIds([first, duplicate], 'TST');

            expect(ids.get(first)).toBe('tst-swift-falcon');
            expect(ids.get(duplicate)).toBe('tst-swift-falcon-2');
        });
    });

    describe('manaFormat', () => {
        it('formats advanced mana costs and strips variable or phyrexian symbols', () => {
            expect(advancedCostOf({ manaCost: createManaCost('{2}{W}{U/R}', 4) }))
                .toBe('{2}{W}{U/R}');
            expect(advancedCostOf({ manaCost: createManaCost('{X}{R}{R}', 2) }))
                .toBe('{R}{R}');
            expect(advancedCostOf({ manaCost: createManaCost('{W/P}{2/B}', 3) }))
                .toBe('{W}{2/B}');
            expect(advancedCostOf({ manaCost: createManaCost('{X}', 0) })).toBe(0);
            expect(manaValueOf({ manaCost: createManaCost('{3}{G}', 4) })).toBe(4);
        });

        it('extracts basic land and tap-add mana abilities', () => {
            expect(producedManaOf({}, ['Plains', 'Island'], true))
                .toEqual([':{W}', ':{U}']);
            expect(producedManaOf(
                { rulesText: '{T}: Add {G} or {W}.\n{T}: Add one mana of any color.' },
                [],
                true
            )).toEqual([':{G}|{W}', ':{Any}']);
        });
    });

    describe('CardsArtifact', () => {
        let previousProject;

        beforeEach(() => {
            previousProject = window.activeProject;
        });

        afterEach(() => {
            window.activeProject = previousProject;
        });

        it('exports single-faced, dual-faced, token, and basic land cards', async () => {
            const creature = createCard({
                baseName: 'Swift Falcon',
                tags: ['flyer'],
                front: {
                    name: 'Swift Falcon',
                    superType: 'Creature',
                    subType: 'Bird',
                    rarity: 'uncommon',
                    manaCost: createManaCost('{1}{W}{U}', 3),
                    colors: [{ char: 'w' }, { char: 'u' }]
                }
            });
            const dfc = createCard({
                baseName: 'Daybreak Seer',
                front: {
                    name: 'Daybreak Seer',
                    superType: 'Legendary Creature',
                    subType: 'Human Wizard',
                    rarity: 'rare',
                    manaCost: createManaCost('{2}{W}', 3),
                    colors: [{ char: 'w' }]
                },
                back: {
                    name: 'Nightfall Archon',
                    superType: 'Legendary Creature',
                    subType: 'Archon',
                    manaCost: createManaCost('', 0),
                    colors: [{ char: 'b' }]
                }
            });
            const land = createCard({
                baseName: 'Plains',
                front: {
                    name: 'Plains',
                    superType: 'Basic Land',
                    subType: 'Plains',
                    rarity: 'common',
                    colors: []
                }
            });
            const token = createCard({
                baseName: 'Soldier Token',
                front: {
                    name: 'Soldier',
                    superType: 'Token Creature',
                    subType: 'Soldier',
                    colors: [{ char: 'w' }]
                }
            });

            const project = createProject([creature, dfc, land, token], {
                'Swift Falcon:front': {
                    filePath: 'images/Swift Falcon.png',
                    hash: '1234567890abcdef'
                },
                'Daybreak Seer:front': {
                    filePath: 'images/Daybreak Seer - front.png',
                    hash: 'aaaa1111bbbb2222'
                },
                'Daybreak Seer:back': {
                    filePath: 'images/Daybreak Seer - back.png',
                    hash: 'cccc3333dddd4444'
                },
                'Plains:front': {
                    filePath: 'images/Plains.png',
                    hash: 'eeee5555ffff6666'
                },
                'Soldier Token:front': {
                    filePath: 'images/Soldier Token.png',
                    hash: '9999000088887777'
                }
            });
            window.activeProject = project;

            const artifact = new CardsArtifact(
                { baseUrl: 'https://example.com/dist/', manaMode: 'advanced' },
                project
            );
            const cards = JSON.parse(await artifact.toBuffer());

            expect(cards['tst-swift-falcon']).toEqual({
                id: 'tst-swift-falcon',
                name: 'Swift Falcon',
                type: 'Creature',
                cost: 3,
                color: ['W', 'U'],
                rarity: 'uncommon',
                set: 'TST',
                subtype: ['Bird'],
                tags: ['flyer'],
                _legal: { CONSTRUCTED: true, LIMITED: true },
                face: {
                    front: {
                        name: 'Swift Falcon',
                        type: 'Creature',
                        cost: '{1}{W}{U}',
                        image: 'https://example.com/dist/images/'
                            + 'Swift%20Falcon.png?h=12345678'
                    }
                }
            });

            expect(cards['tst-daybreak-seer'].face.back).toEqual({
                name: 'Nightfall Archon',
                type: 'Creature',
                cost: 0,
                image: 'https://example.com/dist/images/Daybreak%20Seer%20-%20back.png'
                    + '?h=cccc3333'
            });

            expect(cards['tst-plains']._legal).toEqual({
                CONSTRUCTED: 9999,
                LIMITED: 9999
            });
            expect(cards['tst-plains'].face.front._mana).toEqual([':{W}']);

            expect(cards['tst-soldier-token'].isToken).toBe(true);
            expect(cards['tst-soldier-token']._legal).toBeUndefined();
        });

        it('joins split and aftermath faces consistently', async () => {
            const split = createCard({
                baseName: 'Fire // Ice',
                front: {
                    top: {
                        name: 'Ice',
                        superType: 'Instant',
                        manaCost: createManaCost('{1}{U}', 2),
                        colors: [{ char: 'u' }]
                    },
                    bottom: {
                        name: 'Fire',
                        superType: 'Instant',
                        manaCost: createManaCost('{1}{R}', 2),
                        colors: [{ char: 'r' }]
                    }
                }
            });
            const project = createProject([split], {
                'Fire // Ice:front': {
                    filePath: 'images/Fire Ice.png',
                    hash: '1111222233334444'
                }
            });
            window.activeProject = project;

            const artifact = new CardsArtifact(
                { baseUrl: 'https://example.com/dist', manaMode: 'numeric' },
                project
            );
            const cards = JSON.parse(await artifact.toBuffer());

            expect(cards['tst-fire-ice'].name).toBe('Fire // Ice');
            expect(cards['tst-fire-ice'].cost).toBe(4);
            expect(cards['tst-fire-ice'].face.front.cost).toBe(4);
            expect(cards['tst-fire-ice'].color).toEqual(['U', 'R']);
        });
    });

    describe('GameFileArtifact and TCGArenaExporter', () => {
        it('generates gamefile.json with cards.dataUrl and cardBack', async () => {
            const project = createProject([]);
            const artifact = new GameFileArtifact(
                { baseUrl: 'https://example.com/dist/', cardBackUrl: '' },
                'tcg-arena',
                project
            );
            const gameFile = JSON.parse(await artifact.toBuffer());

            expect(gameFile.name).toBe('Test Expansion');
            expect(gameFile.cardRotation).toBe(90);
            expect(gameFile.cards.dataUrl)
                .toBe('https://example.com/dist/tcg-arena/cards.json');
            expect(gameFile.cards.cardBack)
                .toBe('https://example.com/dist/images/back.png');
            expect(gameFile.deckBuilding.formats.map(f => f.title))
                .toEqual(['Constructed', 'Limited']);
        });

        it('produces one or two outputs depending on includeGameFile', async () => {
            const metadata = { id: 'TCGArenaExporter', folder: 'tcg-arena' };
            const withGameFile = new TCGArenaExporter(
                { includeGameFile: 'yes' },
                metadata
            );
            const cardsOnly = new TCGArenaExporter(
                { includeGameFile: 'no' },
                metadata
            );

            expect(withGameFile.getOutputCount()).toBe(2);
            expect(cardsOnly.getOutputCount()).toBe(1);

            const paths = [];
            for await (const item of withGameFile.produce())
                paths.push(item.filePath);
            expect(paths).toEqual(['cards.json', 'gamefile.json']);
        });
    });
});
