import autoOption from './autoOption.js';

function computeBorderColor(card) {
    return activeGame.borderColors.autoPresetId(card);
}

export default function borderColorOptions() {
    return [autoOption(computeBorderColor), ...activeGame.borderColors.options];
}
