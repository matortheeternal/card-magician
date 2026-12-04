import stampKinds from './stampKinds.js';
import stampBehaviors from './stampBehaviors.js';

const RARE_RARITIES = new Set(['rare', 'mythic', 'special']);
const DEFAULT_KIND_ID = 'standard';

function customKind({ id, name, backing, image, flatImage }) {
    const imageUrl = image?.imageUrl;
    return {
        id,
        name,
        backing,
        imageUrls: {
            holo: imageUrl,
            flat: flatImage?.imageUrl || imageUrl
        }
    };
}

export default class CardStamps {
    constructor(customStampManager) {
        this.customStampManager = customStampManager;
    }

    get behaviors() {
        return stampBehaviors;
    }

    get builtInKinds() {
        return stampKinds;
    }

    get customKinds() {
        return this.customStampManager.collection
            .filter(stamp => stamp.image?.imageUrl)
            .map(customKind);
    }

    get kinds() {
        return [...stampKinds, ...this.customKinds];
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
        return this.stampId(this.defaultKind(project).id, finish);
    }
}
