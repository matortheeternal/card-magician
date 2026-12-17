import CardFrame from '../../Frame/src/CardFrame.js';
import Frame from '../../Frame/src/mixins/Frame.js';
import TrimMasks from '../../Frame/src/mixins/TrimMasks.js';
import VehicleTrim from '../../Frame/src/mixins/VehicleTrim.js';
import SnowTrim from '../../Frame/src/mixins/SnowTrim.js';
import NyxTrim from '../../Frame/src/mixins/NyxTrim.js';
import PathTrim from '../../Frame/src/mixins/PathTrim.js';
import Border from '../../Frame/src/mixins/Border.js';
import Node from '../../Frame/src/mixins/Node.js';
import Crowns from '../../Frame/src/mixins/Crowns.js';
import PT from '../../Frame/src/mixins/PT.js';

export default class ClassFrame extends CardFrame.with(
    Frame,
    TrimMasks,
    VehicleTrim,
    SnowTrim,
    NyxTrim,
    PathTrim,
    Border,
    Node,
    Crowns,
    PT,
) {
    static matches() {
        return true;
    }

    get artDimensions() {
        return { width: 158, height: 446 };
    }

    resolveClassAssetPath(path) {
        return new URL(`../assets/${path}`, import.meta.url).pathname;
    }

    resolveSagaAssetPath(path) {
        return new URL(`../../SagaFrame/assets/${path}`, import.meta.url).pathname;
    }

    get frameSubfolder() {
        if (this.card.isBackDFC?.())
            return 'back';
        if (this.card.hasFaceSymbol?.() || this.card.isFrontDFC?.())
            return 'front';
        return 'class';
    }

    get frameMaskFolder() {
        return this.resolveClassAssetPath('mask/frame');
    }

    get frameMaskFilename() {
        return 'class.webp';
    }

    get frameBlendMaskSubfolder() {
        return this.frameSubfolder === 'class' ? 'saga' : this.frameSubfolder;
    }

    get frameBlendMaskFolder() {
        return this.resolveSagaAssetPath(`mask/${this.frameBlendMaskSubfolder}`);
    }

    get frameFolder() {
        return this.resolveClassAssetPath(`frame/${this.frameSubfolder}`);
    }

    get trimMaskFilename() {
        return this.card.isCreature?.() ? 'creature.webp' : 'saga.webp';
    }

    get trimMaskUrl() {
        const trimMaskPath = `mask/${this.trimMaskFolder}/${this.trimMaskFilename}`;
        return this.resolveSagaAssetPath(trimMaskPath);
    }
}
