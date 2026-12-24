import stampKinds, { stampKindsWithDesigns } from './stampKinds.js';
import stampBehaviors from './stampBehaviors.js';
import stampMasks from './masks/stampMasks.js';

const L = localize('game-magic-stamps');
const RARE_RARITIES = new Set(['rare', 'mythic', 'special']);
const DEFAULT_KIND_ID = 'standard';

function artKey(stamp) {
    return `${stamp.image?.imageUrl}|${stamp.mask}`;
}

function finishedKindId(kind, finish) {
    return finish === 'flat' ? kind.canonId ?? kind.id : kind.id;
}

export default class CardStamps {
    #art = new Map();
    #generation = 0;

    constructor(customStampManager, resolveAssetUrl) {
        this.customStampManager = customStampManager;
        this.resolveAssetUrl = resolveAssetUrl;
    }

    get masks() {
        return stampMasks;
    }

    findMask(id) {
        return stampMasks.find(mask => mask.id === id) ?? stampMasks[0];
    }

    get illustratedStamps() {
        return this.customStampManager.collection
            .filter(stamp => stamp.image?.imageUrl);
    }

    async refresh() {
        const generation = ++this.#generation;
        const entries = await Promise.all(
            this.illustratedStamps.map(stamp => this.renderArt(stamp))
        );
        if (generation !== this.#generation) return;
        this.#art = new Map(entries.filter(Boolean));
        changed(this, 'customKinds');
    }

    async renderArt(stamp) {
        const key = artKey(stamp);
        const cached = this.#art.get(stamp.id);
        if (cached?.key === key) return [stamp.id, cached];
        try {
            return [stamp.id, { key, imageUrls: await this.renderImageUrls(stamp) }];
        } catch (error) {
            log('custom-stamps').warn(`Failed to render stamp ${stamp.name}`, error);
            return null;
        }
    }

    renderImageUrls(stamp) {
        const mask = this.findMask(stamp.mask);
        return mask.render(stamp.image.imageUrl, this.resolveAssetUrl);
    }

    artFor(stamp) {
        return this.#art.get(stamp.id)?.imageUrls ?? null;
    }

    customKind(stamp) {
        const { id, name, backing } = stamp;
        return { id, name, backing, imageUrls: this.artFor(stamp) };
    }

    get behaviors() {
        return stampBehaviors;
    }

    get builtInKinds() {
        return stampKinds;
    }

    get customKinds() {
        return this.customStampManager.collection
            .filter(stamp => this.artFor(stamp))
            .map(stamp => this.customKind(stamp));
    }

    get kinds() {
        return [...stampKindsWithDesigns, ...this.customKinds];
    }

    menuOption(kind, toOption) {
        if (!kind.designs) return toOption(kind);
        return {
            id: `${kind.id}-designs`,
            name: kind.name,
            items: [
                { ...toOption(kind), name: L`Canon` },
                ...kind.designs.map(toOption)
            ]
        };
    }

    findKind(id) {
        return this.kinds.find(kind => kind.id === id);
    }

    findBehavior(id) {
        return stampBehaviors.find(behavior => behavior.id === id) ?? stampBehaviors[0];
    }

    stampId(kindId, finish) {
        return finish === 'flat' ? `flat/${kindId}` : kindId;
    }

    defaultKind(project) {
        return this.findKind(project.defaultStamp) ?? this.findKind(DEFAULT_KIND_ID);
    }

    defaultStampId(project, rarity) {
        const behavior = this.findBehavior(project.stampBehavior);
        const finish = behavior.finishFor(RARE_RARITIES.has(rarity));
        if (!finish) return null;
        return this.stampId(finishedKindId(this.defaultKind(project), finish), finish);
    }
}
