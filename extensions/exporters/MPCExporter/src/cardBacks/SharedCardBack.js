import CardBackLayout from './CardBackLayout.js';

export default class SharedCardBack extends CardBackLayout {
    static matches() {
        return true;
    }

    async *sharedOutputs() {
        yield* this.exporter.cardBackOutputs();
    }

    get outputCount() {
        return this.exporter.savesCardBack ? 1 : 0;
    }
}
