import setInfoFields from './ui/settings/setInfoFields.js';
import MagicCard from './MagicCard.js';
import ProjectKeywordIndex from './domain/ProjectKeywordIndex.js';
import { autoNumberCards } from './domain/autoNumber.js';
import defaultPackStructure from './domain/defaultPackStructure.js';

const SET_FILE_VERSION = 3;
const FIRST_STAMPED_VERSION = 2;
const FIRST_PROJECT_COLLECTIONS_VERSION = 3;
const BACKGROUND_KEYWORD_THRESHOLD = 256;
const LEGACY_EDITOR_SETTINGS = ['suggestOracleTags', 'highlightUnrecognizedRules'];

function predatesProjectCollections(data) {
    return Object.keys(data).length > 0
        && (data.version ?? 0) < FIRST_PROJECT_COLLECTIONS_VERSION;
}

function stampDefaults(data) {
    const predatesStamps = data.version < FIRST_STAMPED_VERSION;
    return predatesStamps ? { stampBehavior: 'none' } : {};
}

export default class MagicProject extends CardMagicianProject {
    #keywordIndex = new ProjectKeywordIndex(this);
    #adoptsUserCollections;
    #migratedReferences = null;

    constructor(data = {}) {
        const info = activeGame.initializeFields(setInfoFields);
        super({
            game: 'magic',
            defaultBackImage: activeGame.resolveAsset('back.png'),
            pack: defaultPackStructure(),
            ...info,
            ...stampDefaults(data),
            ...data,
            version: SET_FILE_VERSION
        });
        this.#adoptsUserCollections = predatesProjectCollections(data);
    }

    async prepareForCards() {
        const adoptUserItems = this.#adoptsUserCollections;
        this.#adoptsUserCollections = false;
        await activeGame.useProjectCollections(this, { adoptUserItems });
    }

    async saveAll(filePath) {
        await super.saveAll(filePath);
        await activeGame.saveProjectCollections();
    }

    async editSetSymbol() {
        const executable = activeGame.config.get('setIconEditorPath', '');
        if (!executable) return super.editSetSymbol();
        if (!this.symbolPath) {
            await dialog.alert('You must save the project first.');
            return;
        }
        try {
            await activeGame.platform.openSvgEditor(executable, this.symbolPath);
        } catch (error) {
            await dialog.alert(
                `Could not open Set Icon Editor: ${error.message}. `
                + 'Check its path in Settings → Magic → Set Icon Editor.'
            );
        }
    }

    async loadCard(filePath, { projectCardCount = 0, baseName } = {}) {
        const card = await MagicCard.load(filePath, baseName);
        if (projectCardCount >= BACKGROUND_KEYWORD_THRESHOLD) {
            card.deferKeywords(this);
            return card;
        }
        card.updateKeywords(this);
        return card;
    }

    get keywordIndexPending() {
        return this.#keywordIndex.pending;
    }

    onActivated() {
        this.#keywordIndex.start();
        this.saveMigratedReferences().catch(error => {
            log('state').warn('Could not save renamed collection references', error);
        });
    }

    async saveMigratedReferences() {
        const migrated = this.#migratedReferences;
        this.#migratedReferences = null;
        if (!migrated) return;
        for (const card of migrated.cards) await card.save();
        if (migrated.projectChanged) await this.save();
    }

    prioritizeCard(card) {
        this.#keywordIndex.index(card);
    }

    updateCardKeywords() {
        this.#keywordIndex.invalidate();
        changed(this, 'keywordIndexPending');
    }

    async afterLoad() {
        this.#migratedReferences = activeGame.applyAdoptedRenames(this);
        activeGame.borderColors.adoptLegacyColors(this.cards);
        this.#keywordIndex.prepare();
        this.updateNumbering();
        for (const key of LEGACY_EDITOR_SETTINGS) {
            if (typeof this[key] !== 'boolean') continue;
            await activeGame.config.set(key, this[key], { onlyIfUnset: true });
            delete this[key];
        }
    }

    afterCardsChanged() {
        this.updateNumbering();
    }

    updateNumbering() {
        autoNumberCards(this);
    }
}
