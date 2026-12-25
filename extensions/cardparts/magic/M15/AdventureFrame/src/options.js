import autoOption from '../../Frame/src/autoOption.js';
import { computePageLayout } from './pageLayout.js';

const L = localize('module-M15-adventure-frame');

export default [{
    id: 'pageLayout',
    label: L`Layout`,
    type: 'select',
    options: [
        autoOption(computePageLayout),
        { id: 'adventure', name: L`Adventure` },
        { id: 'omen', name: L`Omen` },
        { id: 'prepared', name: L`Prepared` },
        { id: 'custom', name: L`Custom` },
    ]
}, {
    id: 'pageStyle',
    label: L`Page Style`,
    type: 'select',
    options: [
        { id: 'name_and_type', name: L`Name and Type` },
        { id: 'name_and_type_omen', name: L`Omen Name and Type` },
        { id: 'name_and_type_flat', name: L`Flat Name and Type` },
        { id: 'prepared', name: L`Prepared` },
        { id: 'name', name: L`Name` },
        { id: 'name_omen', name: L`Omen Name` },
        { id: 'name_flat', name: L`Flat Name` },
        { id: 'blank', name: L`Blank` },
    ]
}, {
    id: 'reversePages',
    label: L`Reverse Pages`,
    type: 'switch',
    default: false
}];
