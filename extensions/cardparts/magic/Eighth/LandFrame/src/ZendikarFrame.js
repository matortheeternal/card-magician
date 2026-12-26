import EighthLandFrame from './EighthLandFrame.js';
import LandSymbol from './mixins/LandSymbol.js';

export default class ZendikarFrame extends EighthLandFrame.with(LandSymbol) {
    static matches() {
        return true;
    }

    get artDimensions() {
        return { width: 323, height: 377 };
    }

    get landStyle() {
        return 'zendikar';
    }
}
