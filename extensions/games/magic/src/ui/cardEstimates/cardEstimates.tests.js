import { useGame } from '../../../../../../src/shared/testing/gameFixture.js';
import { buildCardEstimates } from './cardEstimatesData.js';
import { ESTIMATE_SETTING_IDS } from './cardEstimateSettings.js';

describe('Magic card estimates', () => {
    useGame('magic');

    function makeCard(front) {
        return new activeGame.Card({ front, tags: [] });
    }

    it('places aggressive cards to the right of center and labels them aggro', () => {
        const shock = makeCard({
            name: 'Shock', superType: 'Instant', manaCost: '{R}',
            rulesText: 'Shock deals 2 damage to any target.', rarity: 'common'
        });
        const estimates = buildCardEstimates(shock, activeGame);
        expect(estimates.speed.direction).toBe('fast');
        expect(estimates.speed.positionPercent).toBeGreaterThan(50);
        expect(estimates.speed.fillStartPercent).toBe(50);
        expect(estimates.speed.fillWidthPercent).toBeGreaterThan(0);
        expect(estimates.winRate.formatted).toMatch(/%$/);
        expect(estimates.powerScore).toBeNull();
    });

    it('places controlling cards to the left of center and labels them control', () => {
        const cancel = makeCard({
            name: 'Cancel', superType: 'Instant', manaCost: '{1}{U}{U}',
            rulesText: 'Counter target spell.', rarity: 'common'
        });
        const estimates = buildCardEstimates(cancel, activeGame);
        expect(estimates.speed.direction).toBe('slow');
        expect(estimates.speed.positionPercent).toBeLessThan(50);
        expect(estimates.speed.fillStartPercent).toBe(estimates.speed.positionPercent);
        expect(estimates.speed.fillWidthPercent).toBeGreaterThan(0);
    });

    it('labels midrange cards and includes creature power score with breakdown', () => {
        const bear = makeCard({
            name: 'Bear', superType: 'Creature', subType: 'Bear',
            manaCost: '{1}{G}', power: '2', toughness: '2',
            rulesText: '', rarity: 'common'
        });
        const estimates = buildCardEstimates(bear, activeGame);
        expect(estimates.powerScore.value).toBe(4);
        expect(estimates.powerScore.formatted).toBe('4');
        expect(estimates.powerScore.tooltip).toContain('Distraction Makers');
        expect(estimates.powerScore.tooltip).toContain('Power +2');
    });

    it('returns null when a card has no estimates', () => {
        const forest = makeCard({
            name: 'Forest', superType: 'Basic Land', subType: 'Forest',
            manaCost: '', rulesText: '', rarity: 'common'
        });
        expect(buildCardEstimates(forest, activeGame)).toBeNull();
    });

    it('omits disabled estimate controls based on visibility settings', () => {
        const bear = makeCard({
            name: 'Bear', superType: 'Creature', subType: 'Bear',
            manaCost: '{1}{G}', power: '2', toughness: '2',
            rulesText: '', rarity: 'common'
        });
        const noSpeed = buildCardEstimates(bear, activeGame, undefined, {
            speed: false, winRate: true, powerScore: true
        });
        expect(noSpeed.speed).toBeNull();
        expect(noSpeed.winRate).not.toBeNull();
        expect(noSpeed.powerScore).not.toBeNull();

        const onlyPower = buildCardEstimates(bear, activeGame, undefined, {
            speed: false, winRate: false, powerScore: true
        });
        expect(onlyPower.speed).toBeNull();
        expect(onlyPower.winRate).toBeNull();
        expect(onlyPower.powerScore.value).toBe(4);

        const none = buildCardEstimates(bear, activeGame, undefined, {
            speed: false, winRate: false, powerScore: false
        });
        expect(none).toBeNull();
    });

    it('reads estimate visibility from game config with true defaults', () => {
        const bear = makeCard({
            name: 'Bear', superType: 'Creature', subType: 'Bear',
            manaCost: '{1}{G}', power: '2', toughness: '2',
            rulesText: '', rarity: 'common'
        });
        const overrides = { [ESTIMATE_SETTING_IDS.winRate]: false };
        const fakeGame = {
            oracleAssistance: activeGame.oracleAssistance,
            config: {
                get: (key, fallback) => (key in overrides ? overrides[key] : fallback)
            }
        };
        const estimates = buildCardEstimates(bear, fakeGame);
        expect(estimates.speed).not.toBeNull();
        expect(estimates.winRate).toBeNull();
        expect(estimates.powerScore).not.toBeNull();
    });
});
