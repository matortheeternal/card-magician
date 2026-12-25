import autoOption from '../../../M15/Frame/src/autoOption.js';

const L = localize('module-eighth-frame');

function isColorlessSpell(card) {
    if (card.isLand() || card.isArtifact()) return false;
    return Boolean(card.manaCost) && Boolean(card.colorIdentity?.isColorless());
}

function computeFrame(card) {
    return isColorlessSpell(card) ? 'clear' : 'standard';
}

function computeNyxStyle(card) {
    const hasStarfield = card.isEnchantment?.() && (card.isCreature?.() || card.isArtifact?.());
    return hasStarfield ? 'standard' : 'disabled';
}

export default () => [{
    id: 'frame',
    type: 'select',
    label: L`Frame`,
    options: [
        autoOption(computeFrame),
        { id: 'standard',   name: L`Standard` },
        { id: 'clear',      name: L`Clear` },
    ]
}, {
    id: 'nyxStyle',
    type: 'select',
    label: L`Nyx`,
    options: [
        autoOption(computeNyxStyle),
        { id: 'standard',   name: L`Standard` },
        { id: 'disabled',   name: L`Disabled` },
    ]
}];
