import { effectiveTags } from 'oracle-of-pie';
import { getCardModels } from '../../domain/cardModels.js';
import { isEmblem, isToken } from '../../domain/cardTraits/cardTypes.js';
import { projectDefinitions } from '../../domain/projectMechanics.js';
import { fixingColors } from './fixing.js';
import { isCreatureRemoval, isRemoval, removalMethods } from './removal.js';

const TOKEN_OR_EMBLEM_TEMPLATE = /token|emblem/i;

function isTokenOrEmblemFace(face) {
    return isToken(face) || isEmblem(face)
        || TOKEN_OR_EMBLEM_TEMPLATE.test(face.template ?? '');
}

function cardKeywords(card) {
    card.ensureKeywords();
    return card.keywords ?? [];
}

function projectMechanicNames(project) {
    const definitions = Object.values(projectDefinitions(project)).flat();
    return definitions.filter(definition => !definition.disabled && definition.name)
        .map(definition => definition.name.trim().toLowerCase());
}

function detectedTags(card, game, tags) {
    const suggested = game.oracleAssistance.suggestTags(card);
    return new Set([...tags, ...suggested]);
}

export function asFanRecord(card, game, project) {
    const { tags } = card;
    const roles = new Set(effectiveTags(tags));
    const keywords = cardKeywords(card);
    const mechanics = projectMechanicNames(project);
    const producedMana = game.oracleAssistance.cardProducedMana(card);
    return {
        tags,
        keywords,
        setMechanics: keywords.filter(keyword => mechanics.includes(keyword)),
        isTokenOrEmblem: getCardModels(card).some(isTokenOrEmblemFace),
        isRemoval: isRemoval(roles),
        isCreatureRemoval: isCreatureRemoval(roles),
        removalMethods: removalMethods(roles),
        fixingColors: fixingColors(producedMana, detectedTags(card, game, roles))
    };
}
