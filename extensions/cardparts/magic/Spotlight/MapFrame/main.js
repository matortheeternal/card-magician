import FrameModule from '../../M15/Frame/main.js';
import MapFrame from './src/MapFrame.js';

export default class MapFrameModule extends FrameModule {
    static createOptions() { return []; }

    async init(card) {
        card.frames = [MapFrame];
    }

    bind(card, watch) {
        watch(card, [
            'colorIdentity', 'superType', 'rulesHTML', 'parent'
        ], () => this.updateFrame(card));
    }
}
