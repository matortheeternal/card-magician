import FrameModule from '../Frame/main.js';
import RoomFrame from './src/RoomFrame.js';

export default class RoomFrameModule extends FrameModule {
    static createOptions() {
        return super.createOptions().filter(option => option.id === 'borderColor');
    }

    async init(card) {
        card.canRotate = true;
        card.activeFrame = new RoomFrame(card, this);
    }

    async updateFrame(card) {
        const request = card.activeFrame.buildBackgrounds('frame', card);
        this.frameRequest = request;
        const backgrounds = await request;
        if (request !== this.frameRequest) return;
        this.backgrounds = backgrounds;
        this.requestRender();
    }

    bind(card, watch) {
        card.setAspectRatio(card.activeFrame.artDimensions);
        watch(card, 'borderColor', () => this.updateFrame(card));
        watch(activeProject, 'defaultBorderColor', () => this.updateFrame(card));
        watch(card.top, 'colorIdentity', () => this.updateFrame(card));
        watch(card.bottom, 'colorIdentity', () => this.updateFrame(card));
    }
}
