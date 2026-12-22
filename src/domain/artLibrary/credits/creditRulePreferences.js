import platform from '../../../shared/platformAdapter.js';
import CreditRuleSet from './CreditRuleSet.js';

const STORAGE_KEY = 'art-credit-rules-v1';
const report = createReporter({ unit: 'CreditRulePreferences' });

function validStored(stored) {
    if (!stored || typeof stored !== 'object') return {};
    return {
        rules: Array.isArray(stored.rules) ? stored.rules : [],
        patterns: Array.isArray(stored.patterns) ? stored.patterns.map(String) : [],
        artists: Array.isArray(stored.artists) ? stored.artists.map(String) : []
    };
}

export async function loadCreditRules() {
    const stored = await platform.getStoredData(STORAGE_KEY).catch(error => {
        report('load', error);
    });
    return new CreditRuleSet(validStored(stored));
}

export async function saveCreditRules(ruleSet) {
    try {
        await platform.storeData(STORAGE_KEY, ruleSet.save());
    } catch (error) {
        report('save', error);
    }
}
