import { effectiveTags } from 'oracle-of-pie';
import { getCardModels } from '../../domain/cardModels.js';
import { isEmblem, isToken } from '../../domain/cardTraits/cardTypes.js';
import { entriesFor } from '../../domain/projectMechanics.js';
import { mechanicKey } from '../../domain/parsedMechanics.js';
import { fixingColors } from './fixing.js';
import { removalRecord } from './removal.js';

const TOKEN_OR_EMBLEM_TEMPLATE = /token|emblem/i;

function isTokenOrEmblemFace(face) {
    return isToken(face) || isEmblem(face)
        || TOKEN_OR_EMBLEM_TEMPLATE.test(face.template ?? '');
}

function cardKeywords(card) {
    card.ensureKeywords();
    return card.keywords ?? [];
}

function isEnabledMechanic({ definition }) {
    return !definition.disabled && Boolean(definition.name?.trim());
}

function setMechanics(card, game, project) {
    const keys = game.oracleAssistance.cardMechanicKeys(card, project);
    const entries = entriesFor(project).filter(isEnabledMechanic);
    const used = entries.filter(({ kind, definition }) =>
        keys.has(mechanicKey(kind, definition.name.trim())));
    return used.map(({ definition }) => definition.name.trim());
}

export function asFanRecord(card, game, project) {
    const { tags } = card;
    const roles = new Set(effectiveTags(tags));
    const suggestedTags = game.oracleAssistance.suggestTags(card, project);
    const producedMana = game.oracleAssistance.cardProducedMana(card, project);
    return {
        tags,
        suggestedTags,
        keywords: cardKeywords(card),
        setMechanics: setMechanics(card, game, project),
        isTokenOrEmblem: getCardModels(card).some(isTokenOrEmblemFace),
        ...removalRecord(roles),
        fixingColors: fixingColors(producedMana, new Set([...roles, ...suggestedTags]))
    };
}
