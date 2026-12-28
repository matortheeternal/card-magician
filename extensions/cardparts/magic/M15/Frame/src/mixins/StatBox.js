import imageUrl from '../../../Color/src/imageUrl.js';
import subcardCard from '../subcardCard.js';
import activeTextStructure from '../activeTextStructure.js';

const ManaCost = activeGame.ManaScribe.ManaCost;
const STAT_BOX_PARTS = ['box', 'cost', 'pt'];

const StatBoxMixin = {
    get statBox() {
        if (activeTextStructure(this.card) !== 'statBox') return null;
        const { matchStatBox, matchForcedStatBox } = activeGame.textStructures;
        const text = this.card.rulesText ?? '';
        return (matchStatBox(text) ?? matchForcedStatBox?.(text))?.groups;
    },

    statBoxCard({ cost }) {
        if (!cost) return this.card;
        const colorIdentity = new activeGame.ColorIdentity();
        colorIdentity.addColorSource('cost', ManaCost.parse(cost).symbols);
        const getCardColorKey = () => colorIdentity.colorKey(this.card);
        return subcardCard({ colorIdentity, getCardColorKey }, this.card);
    },

    async resolveStatBoxPart(card, part) {
        const folder = this.resolveAssetPath(`element/prototype/${part}`);
        const image = this.coloredBlend(folder, card, { ext: '.png' });
        return [`--stat-box-${part}-bg`, `url("${await imageUrl(image)}")`];
    },

    async resolveStatBox() {
        const statBox = this.statBox;
        if (!statBox) return null;
        const card = this.statBoxCard(statBox);
        const parts = STAT_BOX_PARTS.map(part => this.resolveStatBoxPart(card, part));
        return { id: 'statBox', style: Object.fromEntries(await Promise.all(parts)) };
    },
};

export default {
    group: 'vars',
    resolve: 'resolveStatBox',
    mixin: StatBoxMixin
};
