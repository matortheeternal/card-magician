import ClassicFrameModule from '../ClassicFrame/main.js';
import TokenFrame from './src/TokenFrame.js';

const TOKEN_OPTIONS = [
    'multicolorGradient', 'artifactGradient', 'hybridStyle', 'borderColor'
];

const L = localize('module-classic-frame');

function addTextBoxGradient(option) {
    if (option.id !== 'multicolorGradient') return option;
    const textBox = { id: 'textBox', name: L`Text Box` };
    return { ...option, options: [textBox, ...option.options] };
}

export default class ClassicTokenFrameModule extends ClassicFrameModule {
    static createOptions() {
        return super.createOptions()
            .filter(opt => TOKEN_OPTIONS.includes(opt.id))
            .map(addTextBoxGradient);
    }

    async init(card) {
        await super.init(card);
        card.frames = [TokenFrame];
    }
}
