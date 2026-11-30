import FrameModule from '../Frame/main.js';
import SplitFrame from './src/SplitFrame.js';
import FusedSplitFrame from './src/FusedSplitFrame.js';
import sideVars from './src/sideVars.js';

const SPLIT_OPTIONS = ['borderColor'];

export default class SplitFrameModule extends FrameModule {
    halfVars = {};

    static createOptions() {
        return super.createOptions().filter(opt => SPLIT_OPTIONS.includes(opt.id));
    }

    async init(card) {
        card.canRotate = true;
        card.frames = [FusedSplitFrame, SplitFrame];
    }

    get cardClasses() {
        return this.card.activeFrame?.cardClasses ?? [];
    }

    async updateTopFrame(card) {
        if (!card.activeFrame || !card.top) return;
        this.topBackgrounds = await card.activeFrame.buildBackgrounds('top', card);
        await this.updateHalfVars(card, 'top');
        this.requestRender({ render: 'renderTop' });
    }

    async updateBottomFrame(card) {
        if (!card.activeFrame || !card.bottom) return;
        this.bottomBackgrounds = await card.activeFrame.buildBackgrounds('bottom', card);
        await this.updateHalfVars(card, 'bottom');
        this.requestRender({ render: 'renderBottom' });
    }

    async updateHalfVars(card, side) {
        const half = card.activeFrame.forSubcard(card[side]);
        const vars = await half.buildBackgrounds('vars', half.card);
        this.halfVars[side] = sideVars(side, vars);
        this.varStyle = { ...this.halfVars.top, ...this.halfVars.bottom };
        if (!card.dom) return;
        card.dom.root.style = this.objectToStyle(this.varStyle);
    }

    async updateFrame(card) {
        const Frame = card.frames.find(frame => {
            return frame.matches(card);
        });
        const frame = new Frame(card, this);
        card.activeFrame = frame;
        this.applyArtDimensions(card);
        changed(card, 'activeFrame');
        const backgrounds = await frame.buildBackgrounds('frame', card);
        if (card.activeFrame !== frame) return;
        this.backgrounds = backgrounds;
        this.updateCardClasses(card);
        this.requestRender({ render: 'render' });
    }

    applyArtDimensions(card) {
        card.setAspectRatio(card.activeFrame.artDimensions);
    }

    bind(card, watch) {
        super.bind(card, watch);
        watch(card, 'fuseText', () => this.updateFrame(card));
        watch(card, 'activeFrame', async () => {
            await this.updateTopFrame(card);
            await this.updateBottomFrame(card);
        });
        watch(card.top, ['colorIdentity', 'parent'],
              () => this.updateTopFrame(card));
        watch(card.bottom, ['colorIdentity', 'parent'],
              () => this.updateBottomFrame(card));
    }

    renderTop() {
        if (!this.topBackgrounds) return;
        return this.topBackgrounds.map(bg => (
            `<div class="bg ${bg.id}" style="${this.objectToStyle(bg.style)}"></div>`
        )).join('\n');
    }

    renderBottom() {
        if (!this.bottomBackgrounds) return;
        return this.bottomBackgrounds.map(bg => (
            `<div class="bg ${bg.id}" style="${this.objectToStyle(bg.style)}"></div>`
        )).join('\n');
    }
}
