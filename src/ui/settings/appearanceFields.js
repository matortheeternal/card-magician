import {
    appearanceDefaults, appearanceOptions
} from '../appearance/appearanceOptions.js';
import { getAppearance, updateAppearance } from '../appearance/appearance.js';
import { escapeHTML } from '../../shared/htmlUtils.js';

const L = localize('appearance');

function renderThemeOption({ id, name }) {
    return `
        <span aria-hidden="true" class="theme-swatches">
            <span data-appearance-theme="${id}" data-appearance-scheme="light"></span>
            <span data-appearance-theme="${id}" data-appearance-scheme="dark"></span>
        </span>
        ${escapeHTML(name)}
    `;
}

const fields = [
    { id: 'scheme', label: L`Color scheme` },
    { id: 'theme', label: L`Theme`, renderOption: renderThemeOption },
    {
        id: 'contrast',
        label: L`Contrast`,
        description: L`Strengthen text, field borders, selection, and focus.`
    }
].map(field => ({ ...field, type: 'radio', options: appearanceOptions[field.id] }));

const quickFields = fields.map(field => (
    field.id === 'theme' ? { ...field, type: 'select' } : field
));

export const appearanceSection = {
    id: 'appearance',
    fields,
    defaults: appearanceDefaults,
    load: getAppearance,
    save: updateAppearance,
    saveError: () => L`Could not save appearance settings.`
};

export const quickAppearanceSection = { ...appearanceSection, fields: quickFields };
