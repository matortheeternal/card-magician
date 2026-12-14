import autoOption from './autoOption.js';

function computeBorderColor(card) {
    return activeGame.borderColors.autoPresetId(card);
}

export default function borderColorOptions() {
    const auto = { ...autoOption(computeBorderColor), projectDefault: true };
    return [auto, ...activeGame.borderColors.options];
}
