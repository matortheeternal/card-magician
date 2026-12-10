import {
    CARD_ZOOM_RANGE, layoutDefaults, layoutOptions
} from '../layout/layoutOptions.js';
import { getLayout, updateLayout } from '../layout/workspaceLayout.js';

const L = localize('workspace-layout');

const fields = [
    {
        id: 'uiZoom',
        type: 'radio',
        label: L`Interface zoom`,
        description: L`Scale the whole application.`,
        options: layoutOptions.uiZoom
    },
    {
        id: 'cardZoom',
        type: 'number',
        label: L`Card preview size (%)`,
        description: L`Leave empty to fit the card to the preview.
            You can also drag the edge of the card preview.`,
        placeholder: L`Auto`,
        min: CARD_ZOOM_RANGE.min,
        max: CARD_ZOOM_RANGE.max,
        step: 5
    },
    {
        id: 'paneLayout',
        type: 'radio',
        label: L`Pane layout`,
        description: L`Arrange the card preview, card list, and card editor.`,
        options: layoutOptions.paneLayout
    }
];

export const layoutSection = {
    id: 'layout',
    fields,
    defaults: layoutDefaults,
    load: getLayout,
    save: updateLayout,
    saveError: () => L`Could not save layout settings.`,
    hide: () => document.body.classList.contains('layout-mobile')
};
