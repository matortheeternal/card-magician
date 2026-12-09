import { effectiveTags } from 'oracle-of-pie';
import { getCardModels } from '../../domain/cardModels.js';
import { isEmblem, isToken } from '../../domain/cardTraits/cardTypes.js';
import { entriesFor } from '../../domain/projectMechanics.js';
import { mechanicKey } from '../../domain/parsedMechanics.js';
import { fixingColors } from './fixing.js';
import { isRemoval, removalMethods, removalTargets } from './removal.js';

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

function detectedTags(card, game, tags) {
    const suggested = game.oracleAssistance.suggestTags(card);
    return new Set([...tags, ...suggested]);
}

export function asFanRecord(card, game, project) {
    const { tags } = card;
    const roles = new Set(effectiveTags(tags));
    const keywords = cardKeywords(card);
    const producedMana = game.oracleAssistance.cardProducedMana(card);
    return {
        tags,
        keywords,
        setMechanics: setMechanics(card, game, project),
        isTokenOrEmblem: getCardModels(card).some(isTokenOrEmblemFace),
        isRemoval: isRemoval(roles),
        removalTargets: removalTargets(roles),
        removalMethods: removalMethods(roles),
        fixingColors: fixingColors(producedMana, detectedTags(card, game, roles))
    };
}
