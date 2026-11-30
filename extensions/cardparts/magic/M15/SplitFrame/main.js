import FrameModule from '../Frame/main.js';
import SplitFrame from './src/SplitFrame.js';
import FusedSplitFrame from './src/FusedSplitFrame.js';
import RoomSplitFrame from './src/RoomSplitFrame.js';
import sideVars from './src/sideVars.js';
import textToHTML from '../Text/src/textToHTML.js';

const L = localize('module-M15-split-frame');
const SPLIT_OPTIONS = ['borderColor'];
const ROOM_SUBTYPE = /\broom\b/i;

export default class SplitFrameModule extends FrameModule {
    halfVars = {};

    static createFields() {
        return [
            {
                id: 'splitLayout',
                type: 'select',
                label: L`Split Layout`,
                default: 'auto',
                options: [
                    { id: 'auto', name: L`Auto` },
                    { id: 'split', name: L`Split` },
                    { id: 'room', name: L`Room` }
                ]
            },
            {
                id: 'roomText',
                type: 'rulesText',
                syntax: 'mtg',
                label: L`Room Reminder Text`,
                default: null
            }
        ];
    }

    static createOptions() {
        return super.createOptions().filter(opt => SPLIT_OPTIONS.includes(opt.id));
    }

    async init(card) {
        card.canRotate = true;
        card.frames = [RoomSplitFrame, FusedSplitFrame, SplitFrame];
        card.isRoom = () => {
            if (card.splitLayout === 'room') return true;
            if (card.splitLayout === 'split') return false;
            return ROOM_SUBTYPE.test(card.bottom?.subType ?? '');
        };
        this.updateFormVisibility(card);
    }

    updateFormVisibility(card) {
        card.showRoomFields = card.isRoom();
        card.showSplitFields = !card.showRoomFields;
        changed(card, ['showRoomFields', 'showSplitFields']);
    }

    updateLayout(card) {
        this.updateFormVisibility(card);
        return this.updateFrame(card);
    }

    renderRoomText(card) {
        if (!card.roomText) return '';
        const html = textToHTML(this.escapeHTML(card.roomText), card);
        return (
            `<auto-fit-text class="text">
                <div class="rules-text">${html}</div>
            </auto-fit-text>`
        );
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
        watch(card, 'splitLayout', () => this.updateLayout(card));
        watch(card.bottom, 'subType', () => this.updateLayout(card));
        watch(card, ['roomText', 'symbolOrder'],
              () => this.requestRender({ render: 'renderRoomText' }));
        watch(card, 'activeFrame', async () => {
            await this.updateTopFrame(card);
            await this.updateBottomFrame(card);
        });
        watch(card.top, ['colorIdentity', 'parent'],
              () => this.updateSideFrame(card, 'top'));
        watch(card.bottom, ['colorIdentity', 'parent'],
              () => this.updateSideFrame(card, 'bottom'));
    }

    updateSideFrame(card, side) {
        if (card.isRoom()) return this.updateFrame(card);
        return side === 'top' ? this.updateTopFrame(card) : this.updateBottomFrame(card);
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
