import ScoredCreature from './ScoredCreature.js';
import { CREATURE_POINT_RULES } from './creaturePointRules.js';

const signed = new Intl.NumberFormat(undefined, { signDisplay: 'always' });

export default class CreaturePoints {
    static scores(parsed) {
        return ScoredCreature.isScorable(parsed);
    }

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
        const line = ({ label, points }) => `${label} ${signed.format(points)}`;
        return this.entries.map(line);
    }
}
