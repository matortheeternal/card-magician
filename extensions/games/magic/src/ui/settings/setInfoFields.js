import defaultSetSymbol from './defaultSymbol.svg.js';
import stampBehaviors from '../../domain/stamps/stampBehaviors.js';
import {
    DEFAULT_COMMON_REMINDER_POLICY,
    DEFAULT_RARE_REMINDER_POLICY,
    REMINDER_POLICY_OPTIONS
} from '../../domain/reminderPolicy.js';
import { DEFAULT_TARGET_MIN_FONT_SIZE } from '../../domain/textFit/estimateTextFit.js';

const L = localize('game-magic');

export const titleField = {
    id: 'title',
    label: L`Title`,
};

export const authorField = {
    id: 'author',
    label: L`Author`,
};

export const descriptionField = {
    id: 'description',
    label: L`Description`,
};

export const illustratorField = {
    id: 'illustrator',
    label: L`Default Artist`,
};

export const legalTextField = {
    id: 'legalText',
    label: L`Copyright`,
};

export const setCodeField = {
    id: 'setCode',
    label: L`Set code`
};

export const languageField = {
    id: 'language',
    label: L`Language`,
    default: L`EN`
};

export const collectorNumberFormatField = {
    id: 'collectorNumberFormat',
    label: L`Collector Number Format`,
    type: 'select',
    options: [
        { id: 'cardCodes', name: L`Card Codes` },
        { id: 'static', name: L`Static (TEST)` },
        { id: 'four', name: '0001' },
        { id: 'threeOutOf', name: '001/999' },
    ]
};

export const rarityOrderField = {
    id: 'rarityOrder',
    label: L`Footer Rarity Order`,
    type: 'select',
    options: [
        { id: 'before', name: L`Before Collector Number` },
        { id: 'after', name: L`After Collector Number` },
    ]
};

export const designerField = {
    id: 'designer',
    label: L`Default Designer`,
};

export const footnoteField = {
    id: 'footnote',
    label: L`Default Footnote`,
};

export const defaultStampField = {
    id: 'defaultStamp',
    label: L`Default Stamp`,
    type: 'select',
    default: 'standard',
    get options() {
        return activeGame.stamps.kinds.map(({ id, name }) => ({ id, name }));
    }
};

export const defaultBorderColorField = {
    id: 'defaultBorderColor',
    label: L`Default Border Color`,
    type: 'select',
    default: 'black',
    get options() {
        return activeGame.borderColors.options;
    }
};

export const cardTextColorField = {
    id: 'cardTextColor',
    label: L`Card Text Color`,
    type: 'select',
    default: 'grey',
    options: [
        { id: 'grey', name: L`Grey` },
        { id: 'black', name: L`Black` }
    ]
};

export const stampBehaviorField = {
    id: 'stampBehavior',
    label: L`Stamp Behavior`,
    type: 'select',
    default: 'raresHolo',
    options: stampBehaviors.map(({ id, name }) => ({ id, name }))
};

export const commonReminderPolicyField = {
    id: 'commonReminderPolicy',
    label: L`Common/Uncommon Reminders`,
    type: 'select',
    default: DEFAULT_COMMON_REMINDER_POLICY,
    options: REMINDER_POLICY_OPTIONS
};

export const rareReminderPolicyField = {
    id: 'rareReminderPolicy',
    label: L`Rare/Mythic Reminders`,
    type: 'select',
    default: DEFAULT_RARE_REMINDER_POLICY,
    options: REMINDER_POLICY_OPTIONS
};

export const targetMinFontSizeField = {
    id: 'targetMinFontSize',
    label: L`Target Minimum Font Size`,
    description: L`The smallest rules text size, in px, you want on a card. `
        + L`Searches like fitsft=2 use it to find cards with room for flavor text.`,
    type: 'number',
    default: DEFAULT_TARGET_MIN_FONT_SIZE,
    min: 8,
    max: 19,
    step: 0.5
};

export const backImageField = {
    id: 'backImage',
    label: L`Card Back Image`,
    type: 'image',
    disableCrop: true
};

export const symbolField = {
    id: 'symbol',
    label: L`Set Symbol`,
    type: 'code',
    default: defaultSetSymbol,
    syntax: 'xml'
};

export default [
    titleField,
    authorField,
    descriptionField,
    illustratorField,
    legalTextField,
    setCodeField,
    languageField,
    collectorNumberFormatField,
    rarityOrderField,
    designerField,
    footnoteField,
    defaultStampField,
    stampBehaviorField,
    commonReminderPolicyField,
    rareReminderPolicyField,
    defaultBorderColorField,
    cardTextColorField,
    targetMinFontSizeField,
    backImageField,
    symbolField
];
