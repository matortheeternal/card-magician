export default class CardBackLayout {
    constructor(exporter) {
        this.exporter = exporter;
    }

    async *faceOutputs(card) {}

    async *sharedOutputs() {}

    get outputCount() {
        return 0;
    }
}
