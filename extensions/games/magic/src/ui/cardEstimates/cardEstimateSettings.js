export const ESTIMATE_SETTING_IDS = Object.freeze({
    speed: 'showEstimatedSpeed',
    winRate: 'showEstimatedWinRate',
    powerScore: 'showPowerScore'
});

export const CARD_ESTIMATE_SETTING_KEYS = Object.freeze(
    Object.values(ESTIMATE_SETTING_IDS)
);

export function getCardEstimateVisibility(config) {
    return {
        speed: config?.get(ESTIMATE_SETTING_IDS.speed, true) ?? true,
        winRate: config?.get(ESTIMATE_SETTING_IDS.winRate, true) ?? true,
        powerScore: config?.get(ESTIMATE_SETTING_IDS.powerScore, true) ?? true
    };
}
