const mainRarities = [
    'common', 'uncommon', 'rare', 'mythic'
];
const PATH_SEPARATOR = /[\\/]/;

export default class TTSArtifact extends ExportArtifact {
    constructor(config) {
        super();
        this.basePath = config.basePath.endsWith('/')
            ? config.basePath
            : config.basePath + '/';
    }

    getCardKey(card) {
        const rarity = String(card?.front?.rarity || 'common');
        if (!mainRarities.includes(rarity))
            return 'other';
        return rarity;
    }

    imageFileName(card) {
        const { filePath } = activeProject.getImageExport(card);
        return filePath?.split(PATH_SEPARATOR).at(-1);
    }

    warnMissingImage(card) {
        log('export').warn(
            `TTS Deck: skipped "${card.baseName}" because it has no exported image. `
            + 'Export card images before exporting to Tabletop Simulator.'
        );
    }

    *cards() {
        for (const card of window.activeProject.cards) {
            const imageFileName = this.imageFileName(card);
            if (!imageFileName) {
                this.warnMissingImage(card);
                continue;
            }
            yield { key: this.getCardKey(card), card, imageFileName };
        }
    }

    createTransform(y = 0, index = 0) {
        return {
            posX: 2.5 * index,
            posY: y,
            posZ: 0,
            rotX: 0,
            rotY: 180,
            rotZ: 180,
            scaleX: 1,
            scaleY: 1,
            scaleZ: 1
        };
    }

    createCardObject(CardID, card) {
        return {
            CardID,
            Name: 'Card',
            Nickname: card.front.name,
            Transform: this.createTransform()
        };
    }

    createCustomDeckEntry(imageFileName) {
        return {
            FaceURL: this.basePath + encodeURIComponent(imageFileName),
            BackURL: this.basePath + `CardBack.jpg`,
            NumHeight: 1,
            NumWidth: 1,
            BackIsHidden: true,
        };
    }

    createDeckObject(rarity, entries, index) {
        const ContainedObjects = [];
        const DeckIDs = [];
        const CustomDeck = {};
        for (let i = 0; i < entries.length; i++) {
            const { card, imageFileName } = entries[i];
            const CardID = 100 * i + 100;
            const DeckKey = (i + 1).toString();
            const cardObject = this.createCardObject(CardID, card);
            ContainedObjects.push(cardObject);
            DeckIDs.push(CardID);
            CustomDeck[DeckKey] = this.createCustomDeckEntry(imageFileName);
        }

        return {
            Name: `DeckCustom`,
            Nickname: `${window.activeProject.setCode} ${rarity} cards`,
            ContainedObjects,
            DeckIDs,
            CustomDeck,
            Transform: this.createTransform(1, index)
        };
    }

    get objectStates() {
        const GroupedCards = {};
        for (const entry of this.cards()) {
            GroupedCards[entry.key] ||= [];
            GroupedCards[entry.key].push(entry);
        }
        return Object.entries(GroupedCards).map(
            ([key, value], index) => this.createDeckObject(key, value, index)
        );
    }

    async toBuffer() {
        return JSON.stringify({ ObjectStates: this.objectStates });
    }
}
