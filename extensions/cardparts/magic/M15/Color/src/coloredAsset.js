import CardskinColoredAsset from './CardskinColoredAsset.js';
import RecoloredAsset from './RecoloredAsset.js';
import BuiltInColoredAsset from './BuiltInColoredAsset.js';
import UnknownColoredAsset from './UnknownColoredAsset.js';
import cardskinAsset from './cardskinAsset.js';

const builtInKeys = new Set(['w', 'u', 'b', 'r', 'g', 'c', 'm', 'a']);

const strategies = [
    CardskinColoredAsset,
    RecoloredAsset,
    BuiltInColoredAsset,
    UnknownColoredAsset
];

function describeColor(key, pathFor) {
    const custom = activeGame.customManaSymbols.customColor(key);
    return {
        key,
        builtIn: builtInKeys.has(key),
        custom,
        cardskinUrl: cardskinAsset(custom, pathFor)
    };
}

export default function coloredAsset(ctx, key, pathFor) {
    const color = describeColor(key, pathFor);
    const Strategy = strategies.find(strategy => strategy.matches(color));
    return new Strategy(ctx, color, pathFor).resolve();
}
