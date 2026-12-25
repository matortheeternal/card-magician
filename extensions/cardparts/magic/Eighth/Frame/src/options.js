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
    if (!card.isEnchantment?.()) return 'disabled';
    return card.isCreature?.() || card.isArtifact?.() ? 'standard' : 'disabled';
}

function computeMiracleStyle(card) {
    return card.isMiracle?.() ? 'standard' : 'disabled';
}

export default () => [{
    id: 'frame',
    type: 'select',
    label: L`Frame`,
    options: [
        autoOption(computeFrame),
        { id: 'standard',   name: L`Standard` },
        { id: 'clear',      name: L`Clear` },
        { id: 'planeshifted', name: L`Planeshifted` },
        { id: 'promo',      name: L`Full-Art Promo` },
        { id: 'dka',        name: L`DKA` },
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
}, {
    id: 'miracleStyle',
    type: 'select',
    label: L`Miracle`,
    options: [
        autoOption(computeMiracleStyle),
        { id: 'standard',   name: L`Standard` },
        { id: 'disabled',   name: L`Disabled` },
    ]
}, {
    id: 'tombstone',
    type: 'switch',
    label: L`Tombstone`,
    default: false
}];
