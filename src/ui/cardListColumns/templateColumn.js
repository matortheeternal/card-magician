import { resolveFaceTemplate } from '../../domain/template/templateRegistry.js';
import { templateName } from '../modals/templatePickerModal/templateLabels.js';

const L = localize('card-list');

function faceTemplateName(face) {
    const template = resolveFaceTemplate(face);
    return template ? templateName(template) : '';
}

function cardTemplateNames(card) {
    const faces = [card.front, card.back].filter(Boolean);
    return new Set(faces.map(faceTemplateName).filter(Boolean));
}

export default {
    id: 'template',
    label: L`Template`,
    width: '180px',
    hiddenByDefault: true,
    data: card => [...cardTemplateNames(card)].join(' // ')
};
