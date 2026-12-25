import FrameModule from '../../M15/Frame/main.js';
import EighthEmblemFrame from './src/EighthEmblemFrame.js';

const INHERITED_OPTIONS = ['borderColor'];

export default class EighthEmblemFrameModule extends FrameModule {
    static createOptions() {
        return super.createOptions()
            .filter(option => INHERITED_OPTIONS.includes(option.id));
    }

    async init(card) {
        await super.init(card);
        card.getCardColorKey = () => 'c';
        card.frames = [EighthEmblemFrame];
    }

    get cardClasses() {
        const classes = [];
        for (const bg of this.backgrounds)
            classes.push(`frame-${bg.id}`);
        return classes;
    }

    async styles() {
        const left = this.resolveAsset('element/name/left.webp');
        const mid = this.resolveAsset('element/name/mid.webp');
        const right = this.resolveAsset('element/name/right.webp');
        return [`:host {
            --emblem-plate-left: url('${left}');
            --emblem-plate-mid: url('${mid}');
            --emblem-plate-right: url('${right}');
        }`];
    }
}
