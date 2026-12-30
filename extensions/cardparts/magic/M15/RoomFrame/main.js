import FrameModule from '../Frame/main.js';
import RoomFrame from './src/RoomFrame.js';
import RoomDarkFrame from './src/RoomDarkFrame.js';

const L = localize('module-M15-room-frame');
const OPTION_IDS = ['frame', 'borderColor'];

export default class RoomFrameModule extends FrameModule {
    static frameOptions = [
        { id: 'standard',       name: L`Room` },
        { id: 'dark', name: L`Dark` },
    ];

    static createOptions() {
        return super.createOptions().filter(({ id }) => OPTION_IDS.includes(id));
    }

    async init(card) {
        card.canRotate = true;
        card.frames = [RoomDarkFrame, RoomFrame];
        this.selectFrame(card);
    }

    get cardClasses() {
        return [`look-${this.card.resolved.frame}`];
    }

    selectFrame(card) {
        const { resolved } = card;
        const Frame = card.frames.find(frame => frame.matches(resolved));
        card.activeFrame = new Frame(resolved, this);
        card.setAspectRatio?.(card.activeFrame.artDimensions);
        changed(card, 'activeFrame');
    }

    async updateFrame(card) {
        this.selectFrame(card);
        const request = card.activeFrame.buildBackgrounds('frame', card);
        this.frameRequest = request;
        const backgrounds = await request;
        if (request !== this.frameRequest) return;
        this.backgrounds = backgrounds;
        this.updateCardClasses(card);
        this.requestRender();
    }

    bind(card, watch) {
        watch(card, ['frame', 'borderColor', 'resolvedStamp'],
              () => this.updateFrame(card));
        watch(activeProject, 'defaultBorderColor', () => this.updateFrame(card));
        watch(card.top, 'colorIdentity', () => this.updateFrame(card));
        watch(card.bottom, 'colorIdentity', () => this.updateFrame(card));
    }
}
