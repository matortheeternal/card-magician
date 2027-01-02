import Oracle, { Keyword } from 'oracle-of-pie';
import {
    stripInlineFormatting,
    wrapLocatorForRawText
} from './inlineFormatting.js';
import { UPRIGHT_SPACED_HEADERS } from './abilityWords.js';
import {
    isAbilityWordLabel,
    isKeywordCostLabel,
    isUprightLabel,
    wrapAbilityWordEmphasis
} from './abilityWordEmphasis.js';
import { getPrintedColors } from './ColorIdentity.js';
import { isCreature } from './cardTraits/cardTypes.js';
import { mechanicFields, projectDefinitions } from './projectMechanics.js';
import { getCardFaces, getCardModels } from './cardModels.js';
import { eligibilityFields, isOracleCard } from './oracleCardEligibility.js';
import { markUnrecognizedText } from './hljsMtg.js';
import { defaultOracleTagStyle, oracleTagStyles } from './oracleTagStyles.js';
import { projectKeywordTagStyles } from './projectKeywordTagStyles.js';
import producedMana from './producedMana.js';
import { parsedMechanicKeys } from './parsedMechanics.js';
import {
    reminderOccurrences,
    rewriteReminderInText
} from './reminderOccurrences.js';
import { previewReminderTemplate } from './reminderPreviews.js';
import { estimateLayout } from './estimateLayouts/estimateLayouts.js';

const REMINDER = /\s*\([^()]*\)/g;
const MULTILINE_REMINDER = /\([^()]*\n[^()]*\)/g;
const INNER_LINE_BREAK = /\s*\n\s*/g;
const KEYWORD_CHOICE = /^your choice of /i;

function mayPrintKeywords(oracle, text) {
    const lines = text.replaceAll('\r', '').replace(MULTILINE_REMINDER, reminder =>
        reminder.replace(INNER_LINE_BREAK, ' ')).split('\n');
    return lines.some(line => {
        const candidate = line.replace(REMINDER, '').trim().replace(KEYWORD_CHOICE, '');
        return Keyword.match(oracle, candidate);
    });
}

function faceMetadata(face, faceCount) {
    const superType = face.superType ?? '';
    return {
        name: face.name ?? '',
        typeLine: face.subType ? `${superType} — ${face.subType}` : superType,
        loyalty: face.loyalty,
        colors: getPrintedColors(face),
        faceCount
    };
}

function estimateFace(face, faceCount, rarity) {
    return {
        ...faceMetadata(face, faceCount),
        text: stripInlineFormatting(face.rulesText ?? ''),
        manaCost: String(face.manaCost ?? ''),
        power: face.power?.toString(),
        toughness: face.toughness?.toString(),
        rarity
    };
}

function estimateInput(card) {
    const layout = estimateLayout(card);
    const rarity = card.front.rarity;
    const faceCount = layout.faces.length;
    const faces = layout.faces.map(face => estimateFace(face, faceCount, rarity));
    return { layout, input: { layout: layout.id, faces } };
}

function cardForFace(face) {
    const root = face.isSubcard ? face.parent() : face;
    return root.parent?.() ?? { front: root };
}

function printedKeywords(parsed) {
    return parsed.text.abilities
        .filter(ability => ability.isKeywordAbility)
        .flatMap(ability => ability.conferredKeywordNames);
}

function enrichLinkedToken(token, cardsByName) {
    if (!token.linkedCard || token.typeLine) return token;
    const card = cardsByName.get(token.linkedCard.toLowerCase());
    if (!card?.front) return token;
    const superType = card.front.superType ?? '';
    const typeLine = card.front.subType
        ? `${superType} — ${card.front.subType}` : superType;
    return typeLine ? { ...token, typeLine } : token;
}

function oracleDefinitionsFor(project) {
    const { keywords, actions, tokens } = projectDefinitions(project);
    const cardsByName = new Map((project?.cards ?? [])
        .map(card => [card.name?.toLowerCase(), card]));
    return {
        keywords,
        actions,
        tokens: tokens.map(token => enrichLinkedToken(token, cardsByName))
    };
}

export default class OracleAssistance {
    eligibilityFields = eligibilityFields;
    faceFields = [
        'name', 'superType', 'subType', 'loyalty', 'manaCost', 'colorOverride',
        ...eligibilityFields
    ];
    defaultTagStyles = oracleTagStyles;
    definitionFields = Object.values(mechanicFields);
    #cache = new WeakMap();
    #estimates = new WeakMap();
    #definitionKey;
    #oracle;
    #keywordStylesKey;
    #keywordStyles = new Map();

    oracleFor(project) {
        const definitions = oracleDefinitionsFor(project);
        const key = JSON.stringify(definitions);
        if (key === this.#definitionKey) return this.#oracle;
        const enabled = Object.entries(definitions).map(([kind, entries]) =>
            [kind, entries.filter(entry => !entry.disabled && entry.name?.trim())]);
        this.#oracle = new Oracle({
            recoverClauses: true,
            definitions: Object.fromEntries(enabled)
        });
        this.#definitionKey = key;
        this.#cache = new WeakMap();
        this.#estimates = new WeakMap();
        return this.#oracle;
    }

    isKeyword(name, project) {
        if (UPRIGHT_SPACED_HEADERS.has(name.toLowerCase())) return true;
        return this.oracleFor(project).isKeyword(name);
    }

    isKeywordCostLabel(name, project) {
        return isKeywordCostLabel(name, this.oracleFor(project), project);
    }

    isAbilityWord(name, project) {
        return isAbilityWordLabel(name, project);
    }

    isUprightLabel(name, project) {
        return isUprightLabel(name, this.oracleFor(project), project);
    }

    wrapAbilityWordEmphasis(text, project = window.activeProject) {
        return wrapAbilityWordEmphasis(text, {
            isAbilityWord: label => this.isAbilityWord(label, project),
            isUprightLabel: label => this.isUprightLabel(label, project)
        });
    }

    keywordTagStyles(project) {
        const keywords = projectDefinitions(project).keywords;
        const colors = window.activeGame.colors;
        const key = JSON.stringify([keywords, colors.keys]);
        if (key === this.#keywordStylesKey) return this.#keywordStyles;
        const styleOf = colorId => colors.get(colorId)?.tagStyle;
        this.#keywordStyles = projectKeywordTagStyles(keywords, styleOf);
        this.#keywordStylesKey = key;
        return this.#keywordStyles;
    }

    defaultTagStyle(tag) {
        const projectStyle = this.keywordTagStyles(window.activeProject).get(tag);
        return projectStyle ?? defaultOracleTagStyle(tag);
    }

    parse(face, text, faceCount, project = window.activeProject) {
        const oracle = this.oracleFor(project);
        const plain = stripInlineFormatting(text ?? '');
        const input = { ...faceMetadata(face, faceCount), text: plain };
        const key = JSON.stringify({ ...input, raw: text ?? '' });
        const cached = this.#cache.get(face);
        if (cached?.key === key) return cached.parsed;
        const parsed = oracle.parseFace(input);
        if (plain !== (text ?? ''))
            parsed.locator = wrapLocatorForRawText(parsed.locator, text);
        this.#cache.set(face, { key, parsed });
        return parsed;
    }

    getSuggestionModels(card) {
        return getCardModels(card);
    }

    cardKeywords(card, project) {
        if (!isOracleCard(card)) return [];
        const oracle = this.oracleFor(project);
        const hasCustomKeywords = Boolean(project?.customKeywords?.length);
        const faceCount = getCardFaces(card).length;
        const keywords = new Set();
        for (const face of this.getSuggestionModels(card)) {
            if (!face.rulesText?.trim()) continue;
            if (!hasCustomKeywords && !mayPrintKeywords(oracle, face.rulesText)) continue;
            const parsed = this.parse(face, face.rulesText, faceCount, project);
            for (const name of printedKeywords(parsed)) keywords.add(name.toLowerCase());
        }
        return [...keywords].sort();
    }

    cardMechanicKeys(card, project) {
        if (!isOracleCard(card)) return new Set();
        const faceCount = getCardFaces(card).length;
        const keys = new Set();
        for (const face of this.getSuggestionModels(card)) {
            if (!face.rulesText?.trim()) continue;
            const parsed = this.parse(face, face.rulesText, faceCount, project);
            for (const key of parsedMechanicKeys(parsed)) keys.add(key);
        }
        return keys;
    }

    faceKeywords(face, project = window.activeProject) {
        if (!face.rulesText?.trim()) return [];
        const oracle = this.oracleFor(project);
        const hasCustomKeywords = Boolean(project?.customKeywords?.length);
        if (!hasCustomKeywords && !mayPrintKeywords(oracle, face.rulesText)) return [];
        const parsed = this.parse(face, face.rulesText, 1, project);
        return printedKeywords(parsed).map(name => name.toLowerCase());
    }

    cardIsFrenchVanilla(card) {
        if (!isOracleCard(card)) return false;
        const faceCount = getCardFaces(card).length;
        return this.getSuggestionModels(card)
            .some(face => this.isFrenchVanillaFace(face, faceCount));
    }

    isFrenchVanillaFace(face, faceCount) {
        if (!isCreature(face) || !face.rulesText?.trim()) return false;
        const { abilities } = this.parse(face, face.rulesText, faceCount).text;
        return abilities.every(ability => ability.isKeywordAbility);
    }

    cardProducedMana(card, project = window.activeProject) {
        if (!isOracleCard(card)) return [];
        const faceCount = getCardFaces(card).length;
        const colors = new Set();
        for (const face of this.getSuggestionModels(card)) {
            const text = face.rulesText ?? '';
            const mana = face.producedMana
                ?? producedMana(this.parse(face, text, faceCount, project));
            for (const color of mana) colors.add(color);
        }
        return [...colors];
    }

    cardEstimate(card, project = window.activeProject) {
        if (!isOracleCard(card)) return null;
        const oracle = this.oracleFor(project);
        const { layout, input } = estimateInput(card);
        const key = JSON.stringify(input);
        const cached = this.#estimates.get(card);
        if (cached?.key === key) return cached.estimate;
        const estimate = { layout, parsed: oracle.parseCard(input) };
        this.#estimates.set(card, { key, estimate });
        return estimate;
    }

    suggestTags(card, project = window.activeProject) {
        if (!isOracleCard(card)) return [];
        const faceCount = getCardFaces(card).length;
        const suggestions = new Set();
        for (const face of this.getSuggestionModels(card)) {
            if (!face.rulesText?.trim()) continue;
            const parsed = this.parse(face, face.rulesText, faceCount, project);
            for (const tag of parsed.tagMatches.keys()) suggestions.add(tag);
        }
        return [...suggestions].sort();
    }

    getRulesCardFaces(face) {
        return getCardFaces(cardForFace(face));
    }

    reminderOccurrences(face, text, project = window.activeProject) {
        const faceCount = this.getRulesCardFaces(face).length;
        const oracle = this.oracleFor(project);
        const parsed = this.parse(face, text, faceCount, project);
        const rarity = face?.rarity ?? face?.parent?.()?.rarity;
        return reminderOccurrences(parsed, project, oracle, rarity);
    }

    rewriteMechanicReminder(
        face, text, name, oldTemplate, newTemplate, project = window.activeProject
    ) {
        const faceCount = this.getRulesCardFaces(face).length;
        const oracle = this.oracleFor(project);
        const parsed = this.parse(face, text, faceCount, project);
        return rewriteReminderInText(parsed, oracle, name, oldTemplate, newTemplate);
    }

    previewReminderTemplate(template, mechanicName) {
        return previewReminderTemplate(template, mechanicName);
    }

    highlightRules(editor, face) {
        const card = cardForFace(face);
        if (!isOracleCard(card)) return;
        const faceCount = getCardFaces(card).length;
        const text = editor.textContent;
        if (!text.trim()) return;
        const parsed = this.parse(face, text, faceCount);
        markUnrecognizedText(editor, parsed);
    }
}
