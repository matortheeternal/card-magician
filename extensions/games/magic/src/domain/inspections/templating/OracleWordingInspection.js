import { WORDING_RULES } from 'oracle-of-pie';
import rulesRange from '../rulesRange.js';
import CardInspection from '../CardInspection.js';
import { TEMPLATING, OUTDATED_WORDING } from '../categories.js';

const L = localize('game-magic');

export default class OracleWordingInspection extends CardInspection {
    constructor(rule) {
        super({
            id: rule.id,
            title: rule.title,
            category: TEMPLATING,
            group: OUTDATED_WORDING,
            description: rule.description,
            resolution: L`Update wording`
        });
        this.rule = rule;
    }

    findingsFor(face, card, project) {
        const text = face.rulesText ?? '';
        if (!text) return [];
        const oracle = activeGame.oracleAssistance.oracleFor(project);
        return this.rule.find(text, { oracle }).map(match => this.toFinding(match));
    }

    toFinding({ expected, replacement, start, end }) {
        const location = rulesRange({ start, end });
        const message = L`“${expected}” should be written “${replacement}”.`;
        const resolution = {
            type: 'replace',
            label: L`Replace with “${replacement}”`,
            expected,
            replacement
        };
        return { message, location, resolution };
    }
}

export const ORACLE_WORDINGS = WORDING_RULES.map(
    rule => new OracleWordingInspection(rule)
);
