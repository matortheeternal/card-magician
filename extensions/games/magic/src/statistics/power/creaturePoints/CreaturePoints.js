import ScoredCreature from './ScoredCreature.js';
import { CREATURE_POINT_RULES } from './creaturePointRules.js';

export default class CreaturePoints {
    constructor(parsed) {
        const creature = new ScoredCreature(parsed);
        this.entries = [];
        for (const Rule of CREATURE_POINT_RULES) {
            const rule = new Rule(creature);
            const { points } = rule;
            if (!points) continue;
            this.entries.push({ label: rule.label, points });
        }
    }

    get total() {
        return this.entries.reduce((sum, entry) => sum + entry.points, 0);
    }

    get lines() {
        return this.entries.map(({ label, points }) => `${label} +${points}`);
    }
}
