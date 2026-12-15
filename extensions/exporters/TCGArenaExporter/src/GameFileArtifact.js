import ImageUrls from './ImageUrls.js';

const DEFAULT_CARD_BACK_PATH = 'images/back.png';
const DEFAULT_GAME_NAME = 'Custom Set';
const DEFAULT_CARD_BACK_COLOR = '#2e241b';

function createDeckBuilding() {
    return {
        mainFilters: ['type', 'cost', 'color', 'rarity'],
        costCurveIgnoredTypes: ['Land'],
        formats: [{
            title: 'Constructed',
            legalityCode: 'CONSTRUCTED',
            gameplay: 'Standard',
            deckRuleset: 'Constructed'
        }, {
            title: 'Limited',
            legalityCode: 'LIMITED',
            gameplay: 'Standard',
            deckRuleset: 'Limited'
        }],
        deckRulesets: {
            Constructed: {
                general: { min: 60, maxPerCard: 4 },
                categories: [{
                    category: 'Sideboard',
                    min: 0,
                    max: 15,
                    ignoreTotalCount: true
                }]
            },
            Limited: {
                general: { min: 40, maxPerCard: 4 },
                categories: [{
                    category: 'Sideboard',
                    min: 0,
                    max: 100,
                    ignoreTotalCount: true
                }]
            }
        }
    };
}

function createSections() {
    return {
        layout: {
            direction: 'column',
            content: [
                { section: 'Creatures' },
                {
                    direction: 'row',
                    content: [
                        { section: 'Mana' },
                        { section: 'Other' }
                    ]
                }
            ]
        },
        sectionsDict: {
            Creatures: {
                isHidden: 'no',
                height: 22,
                alignment: 'CENTER'
            },
            Mana: {
                displayedTitle: 'Lands',
                isHidden: 'no',
                height: 18,
                alignment: 'START',
                noAutoPayTo: true
            },
            Other: {
                isHidden: 'no',
                height: 18,
                alignment: 'END',
                isHorizontalAllowed: true
            },
            Hand: {
                autoPayFrom: true
            }
        },
        autoPlayFromHand: {
            Land: 'Mana',
            Creature: 'Creatures',
            Artifact: 'Other',
            Enchantment: 'Other',
            Planeswalker: 'Other',
            Battle: 'Other',
            Instant: 'Stack',
            Sorcery: 'Stack'
        },
        autoPlayFromStack: {
            Instant: 'Discard',
            Sorcery: 'Discard',
            Creature: 'Creatures',
            Artifact: 'Other',
            Enchantment: 'Other',
            Planeswalker: 'Other',
            Battle: 'Other',
            Land: 'Mana'
        }
    };
}

function createStandardGameplay() {
    return {
        countersStartingValues: [20],
        mulligan: {
            startingHandSize: 7,
            mulliganCycle: {
                steps: ['toBottom', 'draw'],
                selectionRange: { min: 7 }
            }
        },
        newTurn: {
            drawOnStart: false,
            drawPerTurn: 1
        },
        sections: createSections()
    };
}

export default class GameFileArtifact extends ExportArtifact {
    constructor(config, folder, project = window.activeProject) {
        super();
        this.config = config;
        this.folder = folder;
        this.project = project;
    }

    get gameName() {
        return this.project.title || this.project.setCode || DEFAULT_GAME_NAME;
    }

    get urls() {
        return new ImageUrls(this.config.baseUrl);
    }

    get cardBackUrl() {
        const custom = String(this.config.cardBackUrl ?? '').trim();
        return custom || this.urls.urlForPath(DEFAULT_CARD_BACK_PATH);
    }

    createGameFile() {
        return {
            name: this.gameName,
            cardRotation: 90,
            deckBuilding: createDeckBuilding(),
            gameplay: {
                Standard: createStandardGameplay()
            },
            cards: {
                dataUrl: this.urls.urlForPath(`${this.folder}/cards.json`),
                cardBack: this.cardBackUrl,
                cardBackColor: DEFAULT_CARD_BACK_COLOR
            }
        };
    }

    async toBuffer() {
        return JSON.stringify(this.createGameFile(), null, 2) + '\n';
    }
}
