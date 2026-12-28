import makeOptions from './src/options.js';
import borderColorOptions from './src/borderColorOptions.js';
import DevoidFrame from './src/DevoidFrame.js';
import StandardFrame from './src/StandardFrame.js';
import ClearFrame from './src/ClearFrame.js';
import FNMPromoFrame from './src/FNMPromoFrame.js';
import InvertedFrame from './src/InvertedFrame.js';
import PlaneshiftedFrame from './src/PlaneshiftedFrame.js';
import DKAFrame from './src/DKAFrame.js';
import BorderlessDarkFrame from './src/BorderlessDarkFrame.js';
import BorderlessTintedFrame from './src/BorderlessTintedFrame.js';
import EtchedFrame from './src/EtchedFrame.js';
import UniversesBeyondFrame from './src/UniversesBeyondFrame.js';

export default class FrameModule extends CardMagicianModule {
    static createOptions() {
        return makeOptions(this.frameOptions);
    }

    async init(card) {
        card.frames = [
            DevoidFrame,
            ClearFrame,
            InvertedFrame,
            FNMPromoFrame,
            PlaneshiftedFrame,
            DKAFrame,
            BorderlessDarkFrame,
            BorderlessTintedFrame,
            EtchedFrame,
            UniversesBeyondFrame,
            StandardFrame
        ];

        card.hasFaceSymbol = () => Boolean(card.faceSymbol);
        card.isDFC = () => {
            if (card.id === 'back') return true;
            return card.id === 'front' && Object.hasOwn(card.parent(), 'back');
        };
        card.isFrontDFC = () => card.isDFC() && card.id === 'front';
        card.isBackDFC = () => card.id === 'back';
    }

    get cardClasses() {
        const resolved = this.card.resolved;
        const classes = [`color-${resolved.getCardColorKey()}`];
        const meldStyle = resolved.meldStyle || 'none';
        if (meldStyle !== 'none') classes.push(`meld-${meldStyle}`);
        for (const bg of this.backgrounds)
            classes.push(`frame-${bg.id}`);
        classes.push(`art-${this.activeFrame.artSize}`);
        return classes;
    }

    updateCardClasses(card) {
        if (!card.dom) return;
        card.dom.root.className = this.cardClasses.join(' ');
        card.dom.root.style = this.objectToStyle(this.varStyle || {});
    }

    async updateFrame(card) {
        if (!card.parent || card.rulesHTML === undefined) return;
        const resolved = card.resolved;
        const Frame = card.frames.find(frame => frame.matches(resolved));
        this.activeFrame = new Frame(resolved, this);
        card.setAspectRatio(this.activeFrame.artDimensions);
        card.activeFrame = () => this.activeFrame;
        changed(card, 'activeFrame');
        this.backgrounds = await this.activeFrame.buildBackgrounds('frame', card);
        const vars = await this.activeFrame.buildBackgrounds('vars', card);
        this.varStyle = Object.assign({}, ...vars.map(v => v.style));
        this.updateCardClasses(card);
        this.requestRender();
    }

    bind(card, watch) {
        watch(card, [
            'colorIdentity', 'faceSymbol', 'alias', 'superType', 'subType', 'rulesHTML',
            'parent', 'frame', 'artSize', 'hybridStyle', 'hybridBlendStyle', 'crownStyle',
            'nyxStyle', 'pathStyle', 'vehicleStyle', 'snowStyle', 'scrollsStyle',
            'draftStyle', 'miracleStyle', 'spreeStyle', 'ubStyle', 'meldStyle',
            'otherFrameOptions', 'borderColor', 'resolvedFaceSymbol', 'resolvedStamp',
            'textStructure'
        ], () => this.updateFrame(card));
        watch(activeGame.borderColors, 'presets', () => this.borderColorsChanged(card));
        watch(activeProject, 'defaultBorderColor', () => this.updateFrame(card));
    }

    get borderColorField() {
        return this.options.find(field => field.id === 'borderColor');
    }

    borderColorsChanged(card) {
        this.refreshBorderColorOptions();
        return this.updateFrame(card);
    }

    refreshBorderColorOptions() {
        const field = this.borderColorField;
        if (!field) return;
        field.options = borderColorOptions();
        changed(field);
    }

    render() {
        if (!this.backgrounds) return;
        return this.backgrounds.map(bg => (
            `<div
                class="bg frame-${bg.id}"
                style="${this.objectToStyle(bg.style)}"
            ></div>`
        )).join('\n');
    }
}
