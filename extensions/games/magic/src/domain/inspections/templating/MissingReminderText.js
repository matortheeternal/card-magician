import rulesRange from '../rulesRange.js';
import CardInspection from '../CardInspection.js';
import { TEMPLATING, REMINDER_TEXT } from '../categories.js';
import { rarityOf } from '../faceTraits.js';
import { shouldRecommendReminder } from '../../reminderPolicy.js';
import keywordAbilities from './keywordAbilities.js';

const L = localize('game-magic');

function unexplainedKeyword(ability, rarity, project) {
    if (ability.reminders.length) return null;
    return ability.keywords.names.find(keyword =>
        shouldRecommendReminder(keyword, { rarity, project })) ?? null;
}

export default class MissingReminderText extends CardInspection {
    constructor() {
        super({
            id: 'missing-reminder-text',
            title: L`Missing keyword reminder text`,
            category: TEMPLATING,
            group: REMINDER_TEXT,
            description: L`Keywords that should have reminder text for this project.`
        });
    }

    findingsFor(face, card, project) {
        const rarity = rarityOf(face);
        const findings = [];
        for (const { ability, range } of keywordAbilities(face, card)) {
            const keyword = unexplainedKeyword(ability, rarity, project);
            if (!keyword) continue;
            const name = keyword[0].toUpperCase() + keyword.slice(1);
            findings.push({
                message: L`${name} is missing reminder text.`,
                location: rulesRange(range)
            });
        }
        return findings;
    }
}
