import BlackBleed from './BlackBleed.js';
import StretchBleed from './StretchBleed.js';
import MirrorBleed from './MirrorBleed.js';

const bleedStrategies = [BlackBleed, StretchBleed, MirrorBleed];

export function createBleedStrategy(id) {
    const Strategy = bleedStrategies.find(strategy => strategy.id === id);
    return new (Strategy ?? bleedStrategies[0])();
}

export function bleedStrategyOptions() {
    return bleedStrategies.map(strategy => ({ id: strategy.id, name: strategy.label }));
}
