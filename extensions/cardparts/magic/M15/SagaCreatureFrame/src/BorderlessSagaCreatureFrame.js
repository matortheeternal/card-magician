import BorderlessSagaFrame from '../../SagaFrame/src/BorderlessSagaFrame.js';
import isNotched from '../../Frame/src/isNotched.js';

export default class BorderlessSagaCreatureFrame extends BorderlessSagaFrame {
    resolveSagaCreatureAssetPath(path) {
        return new URL(`../assets/${path}`, import.meta.url).pathname;
    }

    get frameId() {
        return 'borderlessSagaCreature';
    }

    get isNotched() {
        return isNotched(this.card);
    }

    get frameShape() {
        return this.shapedName(this.stampShape ? null : 'standard');
    }

    get frameFolder() {
        const path = `borderless/frame/${this.frameShape}`;
        return this.resolveSagaCreatureAssetPath(path);
    }

    get borderMaskUrl() {
        const name = this.shapedName('borderless');
        return this.resolveAssetPath(`mask/border/${name}.webp`);
    }
}
