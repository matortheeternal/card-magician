import SigilSifter from 'sigil-sifter';
import Magic from '@sigil-sifter/magic';
import CardMagicianMagic from '@sigil-sifter/magic-cm';
import CardMagicianCard from '@sigil-sifter/magic-cm/card';
import { equivalentTags } from 'oracle-of-pie';
import { getCardFaces, getCardModels } from '../cardModels.js';

const KEYWORD_INDEX_PENDING = Symbol();

class MagicSearchCard extends CardMagicianCard {
    constructor(sifter, card, waitForIndex = false) {
        super(sifter, card.resolveLazily());
        this.projectCard = card;
        this.waitForIndex = waitForIndex;
    }

    get faces() {
        return this.cache('faces', () => getCardModels(this.card));
    }

    get isDFC() {
        return getCardFaces(this.card).length > 1;
    }

    get isSplit() {
        const { front } = this.card;
        return super.isSplit || Boolean(front.top && front.bottom);
    }

    get keywords() {
        if (this.waitForIndex) throw KEYWORD_INDEX_PENDING;
        this.projectCard.ensureKeywords?.();
        return this.projectCard.keywords ?? [];
    }

    get tags() {
        return equivalentTags(super.tags);
    }
}

function searchColors(colors) {
    return colors.custom.map(({ id, name }) => ({ id, name }));
}

export default class MagicSearch {
    constructor(colors) {
        this.sifter = new SigilSifter();
        const customColors = () => searchColors(colors);
        Magic(this.sifter, CardMagicianCard, { customColors });
        CardMagicianMagic(this.sifter);
        this.sifter.setInputAdapter(MagicSearchCard);
    }

    filter(cards, query) {
        return this.sifter.filter(cards, query);
    }

    filterForDisplay(cards, query, project) {
        if (!project.keywordIndexPending) return this.filter(cards, query);
        const filter = this.sifter.compile(query);
        try {
            return cards.filter(card =>
                filter.test(new MagicSearchCard(this.sifter, card, true))
            );
        } catch (error) {
            if (error === KEYWORD_INDEX_PENDING) return null;
            throw error;
        }
    }
}
