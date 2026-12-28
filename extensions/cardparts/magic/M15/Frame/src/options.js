import autoOption from './autoOption.js';
import borderColorOptions from './borderColorOptions.js';
import hasDevoid from './hasDevoid.js';
import activeTextStructure from './activeTextStructure.js';

const BORDERLESS_FRAMES = new Set(['borderlessDark', 'borderlessTinted']);
const L = localize('module-M15-frame');

function isColorlessSpell(card) {
    if (card.isLand() || card.isArtifact()) return false;
    if (!card.manaCost) return false;
    return Boolean(card.colorIdentity?.isColorless());
}

function computeFrame(card) {
    if (hasDevoid(card)) return 'devoid';
    if (isColorlessSpell(card)) return 'clear';
    return 'standard';
}

function computeArtSize(card) {
    const structure = activeTextStructure(card);
    if (structure === 'station') return 'spacecraft';
    if (card.frame === 'devoid' || card.frame === 'clear')
        return 'frameless';
    if (structure === 'mutate') return 'mutate';
    if (BORDERLESS_FRAMES.has(card.frame)) return 'borderless';
    return 'standard';
}

function computeCrownStyle(card) {
    if (!card.isLegendary?.()) return 'disabled';
    if (card.isCompanion?.()) return 'companion';
    if (card.isBrawl?.()) return 'brawl';
    if ((card.nyxStyle ?? 'disabled') !== 'disabled') return 'nyx';
    return 'standard';
}

function hasNyxTrim(card) {
    if (!card.isEnchantment?.()) return false;
    return card.frame !== 'etched' || Boolean(card.isCreature?.());
}

function computeNyxStyle(card) {
    return hasNyxTrim(card) ? 'standard' : 'disabled';
}

function computePathStyle(card) {
    return card.isPathbound?.() ? 'standard' : 'disabled';
}

function computeVehicleStyle(card) {
    return card.isVehicle?.() ? 'standard' : 'disabled';
}

function computeSnowStyle(card) {
    return card.isSnow?.() ? 'standard' : 'disabled';
}

function computeScrollsStyle(card) {
    return card.isConspiracy?.() ? 'standard' : 'disabled';
}

function computeMiracleStyle(card) {
    return card.isMiracle?.() ? 'standard' : 'disabled';
}

function computeSpreeStyle(card) {
    return card.isSpree?.() ? 'standard' : 'disabled';
}

function frameChoices(choices) {
    if (!choices?.length) return defaultFrameChoices();
    const automatic = choices.find(choice => choice.id === 'auto')
        ?? autoOption(() => choices[0].id);
    return [automatic, ...choices.filter(choice => choice.id !== 'auto')];
}

function defaultFrameChoices() {
    return [
        autoOption(computeFrame),
        { id: 'standard',        name: L`Standard` },
        { id: 'devoid',          name: L`Devoid` },
        { id: 'clear',           name: L`Clear` },
        { id: 'fnm',             name: L`FNM Promo` },
        { id: 'dka',             name: L`DKA` },
        { id: 'inverted',        name: L`Inverted` },
        { id: 'planeshifted',    name: L`Planeshifted` },
        { id: 'borderlessDark',  name: L`Borderless Dark` },
        { id: 'borderlessTinted', name: L`Borderless Tinted` },
        { id: 'etched',          name: L`Etched` },
    ];
}

export default (frameOptions) => ([{
    id: 'frame',
    label: L`Frame`,
    type: 'select',
    options: frameChoices(frameOptions)
}, {
    id: 'artSize',
    type: 'select',
    label: L`Art Size`,
    options: [
        autoOption(computeArtSize),
        { id: 'standard',         name: L`Standard` },
        { id: 'frameless',        name: L`Frameless` },
        { id: 'borderless',       name: L`Borderless` },
        { id: 'spacecraft',       name: L`Spacecraft` },
        { id: 'puma',             name: L`Side Blend` },
        { id: 'clearTops',        name: L`Top Blend` },
        { id: 'mutate',           name: L`Mutate` },
        { id: 'pumaMutate',       name: L`Side Blend Mutate` },
    ]
}, {
    id: 'crownStyle',
    type: 'select',
    label: L`Crown`,
    options: [
        { id: 'auto',       name: L`Auto`, compute: computeCrownStyle },
        { id: 'standard',   name: L`Standard` },
        { id: 'nyx',        name: L`Nyx` },
        { id: 'companion',  name: L`Companion` },
        { id: 'brawl',      name: L`Brawl` },
        { id: 'disabled',   name: L`Disabled` },
    ]
}, {
    id: 'nyxStyle',
    type: 'select',
    label: L`Nyx`,
    options: [
        { id: 'auto',       name: L`Auto`, compute: computeNyxStyle },
        { id: 'standard',   name: L`Standard` },
        { id: 'star',       name: L`Star` },
        { id: 'disabled',   name: L`Disabled` },
    ]
}, {
    id: 'pathStyle',
    type: 'select',
    label: L`Path`,
    options: [
        { id: 'auto',       name: L`Auto`, compute: computePathStyle },
        { id: 'standard',   name: L`Standard` },
        { id: 'disabled',   name: L`Disabled` },
    ]
}, {
    id: 'vehicleStyle',
    type: 'select',
    label: L`Vehicle`,
    options: [
        { id: 'auto',       name: L`Auto`, compute: computeVehicleStyle },
        { id: 'standard',   name: L`Standard` },
        { id: 'disabled',   name: L`Disabled` },
    ]
}, {
    id: 'snowStyle',
    type: 'select',
    label: L`Snow`,
    options: [
        { id: 'auto',       name: L`Auto`, compute: computeSnowStyle },
        { id: 'standard',   name: L`Standard` },
        { id: 'disabled',   name: L`Disabled` },
    ]
}, {
    id: 'scrollsStyle',
    type: 'select',
    label: L`Scrolls`,
    options: [
        { id: 'auto',       name: L`Auto`, compute: computeScrollsStyle },
        { id: 'standard',   name: L`Standard` },
        { id: 'disabled',   name: L`Disabled` },
    ]
}, {
    id: 'draftStyle',
    type: 'select',
    label: L`Draft`,
    options: [
        { id: 'auto',       name: L`Auto`, compute: computeScrollsStyle },
        { id: 'standard',   name: L`Standard` },
        { id: 'disabled',   name: L`Disabled` },
    ]
}, {
    id: 'miracleStyle',
    type: 'select',
    label: L`Miracle`,
    options: [
        { id: 'auto',       name: L`Auto`, compute: computeMiracleStyle },
        { id: 'standard',   name: L`Standard` },
        { id: 'disabled',   name: L`Disabled` },
    ]
}, {
    id: 'spreeStyle',
    type: 'select',
    label: L`Spree`,
    options: [
        { id: 'auto',       name: L`Auto`, compute: computeSpreeStyle },
        { id: 'standard',   name: L`Standard` },
        { id: 'disabled',   name: L`Disabled` },
    ]
}, {
    id: 'ubStyle',
    type: 'select',
    label: L`Universes Beyond`,
    options: [
        // TODO: how do we compute this when it's auto?
        { id: 'auto',       name: L`Auto`, compute: () => 'disabled' },
        { id: 'standard',   name: L`Standard` },
        { id: 'disabled',   name: L`Disabled` },
    ]
}, {
    id: 'hybridStyle',
    type: 'multiselect',
    label: L`Hybrid Style`,
    options: [
        { id: 'reverse',    name: L`Reverse` },
        { id: 'vertical',   name: L`Vertical` },
    ]
}, {
    id: 'hybridBlendStyle',
    type: 'select',
    label: L`Hybrid Blend Style`,
    options: [
        { id: 'grey',   name: L`Grey` },
        { id: 'gold',   name: L`Gold` },
        { id: 'hybrid', name: L`Hybrid` },
    ]
}, {
    id: 'meldStyle',
    type: 'select',
    label: L`Meld Style`,
    options: [
        { id: 'none',   name: L`None` },
        { id: 'top',    name: L`Top` },
        { id: 'bottom', name: L`Bottom` },
    ]
}, {
    id: 'otherFrameOptions',
    type: 'checkboxlist',
    label: L`Extra options`,
    options: [
        { id: 'avoidCoveringDevoid', name: L`Avoid covering devoid` }
    ],
    default: { avoidCoveringDevoid: true }
}, {
    id: 'borderColor',
    type: 'select',
    label: L`Border Color`,
    options: borderColorOptions(),
    default: 'auto'
}]);
