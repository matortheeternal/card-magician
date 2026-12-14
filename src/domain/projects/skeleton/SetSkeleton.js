import YAMLSerializer from '../serializers/YAMLSerializer.js';
import { AUTO_TEMPLATE } from '../../template/autoTemplate.js';

export const SKELETON_FILE_VERSION = 1;
export const SKELETON_EXTENSION = '.cmsk';

function markAsSkeletonSlot(card) {
    Object.defineProperty(card, 'isSkeletonSlot', {
        value: true,
        enumerable: false,
        configurable: true
    });
    return card;
}

export function createSkeletonSlot(CardClass, data = {}) {
    const card = new CardClass(data);
    card.front ??= {};
    card.front.template ??= AUTO_TEMPLATE;
    return markAsSkeletonSlot(card);
}

export async function cloneSlotToCard(slot, CardClass) {
    const serializer = new YAMLSerializer();
    const raw = await serializer.deserialize(await serializer.serialize(slot));
    const card = new CardClass(raw);
    card.front ??= {};
    card.front.template ??= AUTO_TEMPLATE;
    return card;
}

export default class SetSkeleton {
    constructor(options = {}) {
        const {
            name = '',
            game = '',
            version = SKELETON_FILE_VERSION,
            slots = []
        } = options;
        this.version = version;
        this.game = game;
        this.name = name;
        this.slots = slots.map(slot => markAsSkeletonSlot(slot));
    }

    static fromData(data, CardClass) {
        const cards = Array.isArray(data?.cards) ? data.cards : [];
        const slots = cards.map(cardData => createSkeletonSlot(CardClass, cardData));
        return new this({
            version: data?.version ?? SKELETON_FILE_VERSION,
            game: data?.game ?? '',
            name: data?.name ?? '',
            slots
        });
    }

    static async load(filePath, CardClass) {
        const data = await YAMLSerializer.load(filePath);
        return this.fromData(data, CardClass);
    }

    toSerializableData() {
        return {
            version: this.version,
            game: this.game,
            name: this.name,
            cards: this.slots
        };
    }

    async save(filePath) {
        await YAMLSerializer.save(filePath, this.toSerializableData());
    }

    addSlot(CardClass, data = {}) {
        const slot = createSkeletonSlot(CardClass, data);
        this.slots.push(slot);
        return slot;
    }

    removeSlots(slotsToRemove) {
        const targets = new Set(slotsToRemove);
        this.slots = this.slots.filter(slot => !targets.has(slot));
    }
}
