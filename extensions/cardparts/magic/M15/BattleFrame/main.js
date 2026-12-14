import FrameModule from '../Frame/main.js';
import autoOption from '../Frame/src/autoOption.js';
import BattleFrame from './src/BattleFrame.js';

const L = localize('module-M15-battle-frame');

const PARENT_OPTION_IDS = [
    'nyxStyle', 'snowStyle', 'vehicleStyle', 'ubStyle',
    'hybridStyle', 'hybridBlendStyle', 'borderColor'
];

export default class BattleFrameModule extends FrameModule {
    static createOptions() {
        return [
            {
                id: 'artSize',
                type: 'select',
                label: L`Art Size`,
                options: [
                    autoOption(() => 'fullart'),
                    { id: 'fullart',    name: L`Full Art` },
                    { id: 'borderless', name: L`Borderless` },
                    { id: 'boxed',      name: L`Boxed` },
                    { id: 'spillover',  name: L`Spillover` },
                ]
            },
            ...super.createOptions().filter(
                opt => PARENT_OPTION_IDS.includes(opt.id)
            ),
        ];
    }

    async init(card) {
        await super.init(card);
        card.canRotate = true;
        card.frames = [BattleFrame];
    }

    get cardClasses() {
        const classes = super.cardClasses;
        for (const bg of this.underlays ?? [])
            classes.push(`frame-${bg.id}`);
        if (this.card.hasFaceSymbol?.())
            classes.push('has-face-symbol');
        if (this.activeFrame?.showNotch)
            classes.push('has-notch');
        return classes;
    }

    async updateFrame(card) {
        if (!card.parent || card.rulesHTML === undefined) return;
        const resolved = card.resolved;
        const Frame = card.frames.find(frame => frame.matches(resolved));
        this.activeFrame = new Frame(resolved, this);
        card.setAspectRatio(this.activeFrame.artDimensions);
        card.activeFrame = () => this.activeFrame;
        changed(card, 'activeFrame');
        this.underlays = await this.activeFrame.buildBackgrounds('underlay', card);
        this.backgrounds = await this.activeFrame.buildBackgrounds('frame', card);
        const vars = await this.activeFrame.buildBackgrounds('vars', card);
        this.varStyle = Object.assign({}, ...vars.map(v => v.style));
        this.updateCardClasses(card);
        this.requestRender({ render: 'renderUnderlay' });
        this.requestRender();
    }

    bind(card, watch) {
        super.bind(card, watch);
        watch(card, ['showNotchPT'], () => this.updateFrame(card));
    }

    renderBackgrounds(backgrounds) {
        if (!backgrounds) return;
        return backgrounds.map(bg => (
            `<div
                class="bg frame-${bg.id}"
                style="${this.objectToStyle(bg.style)}"
            ></div>`
        )).join('\n');
    }

    renderUnderlay() {
        return this.renderBackgrounds(this.underlays);
    }

    render() {
        return this.renderBackgrounds(this.backgrounds);
    }
}
