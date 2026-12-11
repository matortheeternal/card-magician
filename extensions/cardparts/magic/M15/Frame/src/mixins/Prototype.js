import imageUrl from '../../../Color/src/imageUrl.js';
import subcardCard from '../subcardCard.js';

const ManaCost = activeGame.ManaScribe.ManaCost;
const PROTOTYPE_PARTS = ['box', 'cost', 'pt'];

const PrototypeMixin = {
    get prototype() {
        const { matchPrototype } = activeGame.textStructures;
        return matchPrototype(this.card.rulesText ?? '')?.groups;
    },

    prototypeCard({ cost }) {
        const colorIdentity = new activeGame.ColorIdentity();
        colorIdentity.addColorSource('cost', ManaCost.parse(cost).symbols);
        const getCardColorKey = () => colorIdentity.colorKey(this.card);
        return subcardCard({ colorIdentity, getCardColorKey }, this.card);
    },

    async resolvePrototypePart(card, part) {
        const folder = this.resolveAssetPath(`element/prototype/${part}`);
        const image = this.coloredBlend(folder, card, { ext: '.png' });
        return [`--prototype-${part}-bg`, `url("${await imageUrl(image)}")`];
    },

    async resolvePrototype() {
        const prototype = this.prototype;
        if (!prototype) return null;
        const card = this.prototypeCard(prototype);
        const parts = PROTOTYPE_PARTS.map(part => this.resolvePrototypePart(card, part));
        return { id: 'prototype', style: Object.fromEntries(await Promise.all(parts)) };
    },
};

export default {
    group: 'vars',
    resolve: 'resolvePrototype',
    mixin: PrototypeMixin
};
