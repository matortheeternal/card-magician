import { getCardModels } from '../cardModels.js';
import { createCondition } from './conditions/borderConditions.js';

const L = localize('game-magic');
const HEX_COLOR = /^#[0-9a-f]{6}$/i;
const DEFAULT_PRESET_ID = 'black';
const AUTO_OPTION_ID = 'auto';

const builtInPresets = () => [
    { id: 'black', name: L`Black`, color: '#000000' },
    { id: 'white', name: L`White`, color: '#ffffff' },
    { id: 'silver', name: L`Silver`, color: '#b4b4b4' },
    { id: 'gold', name: L`Gold`, color: '#c8a65a' },
];

function isHexColor(value) {
    return HEX_COLOR.test(value ?? '');
}

function linearizeChannel(channel) {
    const s = channel / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

function relativeLuminance(hex) {
    const r = linearizeChannel(parseInt(hex.slice(1, 3), 16));
    const g = linearizeChannel(parseInt(hex.slice(3, 5), 16));
    const b = linearizeChannel(parseInt(hex.slice(5, 7), 16));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

const LIGHT_LUMINANCE_THRESHOLD = 0.179;

function presetMatches(preset, face) {
    const conditions = (preset.conditions ?? []).map(createCondition);
    if (!conditions.length) return false;
    return conditions.every(condition => condition?.matches(face));
}

export default class BorderColors {
    constructor(customBorderColorManager) {
        this.customBorderColorManager = customBorderColorManager;
        this.builtIn = builtInPresets();
    }

    get custom() {
        return this.customBorderColorManager.collection;
    }

    get reservedIds() {
        return [AUTO_OPTION_ID, ...this.builtIn.map(preset => preset.id)];
    }

    get presets() {
        return [...this.builtIn, ...this.custom];
    }

    get options() {
        return this.presets.map(({ id, name }) => ({ id, name }));
    }

    find(id) {
        return this.presets.find(preset => preset.id === id)
            ?? this.presets.find(preset => preset.id === DEFAULT_PRESET_ID);
    }

    autoPresetId(face, project = window.activeProject) {
        const preset = this.custom.find(custom => presetMatches(custom, face));
        return preset?.id ?? this.find(project?.defaultBorderColor).id;
    }

    colorFor(value) {
        return isHexColor(value) ? value : this.find(value).color;
    }

    isLight(value) {
        return relativeLuminance(this.colorFor(value)) > LIGHT_LUMINANCE_THRESHOLD;
    }

    textColorFor(value) {
        return this.isLight(value) ? 'black' : 'white';
    }

    searchName(value) {
        if (isHexColor(value)) return value.toLowerCase();
        const preset = this.find(value);
        return this.builtIn.includes(preset) ? preset.id : preset.name.toLowerCase();
    }

    presetIdFor(color) {
        const normalized = color.toLowerCase();
        const preset = this.findByColor(normalized) ?? this.createPreset(normalized);
        return preset.id;
    }

    findByColor(color) {
        return this.presets.find(preset => preset.color.toLowerCase() === color);
    }

    createPreset(color) {
        const preset = this.customBorderColorManager.create(color);
        preset.color = color;
        this.changed();
        return preset;
    }

    adoptLegacyColors(cards) {
        for (const face of cards.flatMap(getCardModels))
            this.adoptLegacyColor(face);
    }

    adoptLegacyColor(face) {
        if (!isHexColor(face.borderColor)) return;
        face.borderColor = this.presetIdFor(face.borderColor);
    }

    changed() {
        changed(this, 'presets');
    }
}
