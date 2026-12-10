import RecoloredAsset from './RecoloredAsset.js';
import BuiltInColoredAsset from './BuiltInColoredAsset.js';
import UnknownColoredAsset from './UnknownColoredAsset.js';

const builtInKeys = new Set(['w', 'u', 'b', 'r', 'g', 'c', 'm', 'a']);

const strategies = [
    RecoloredAsset,
    BuiltInColoredAsset,
    UnknownColoredAsset
];

function describeColor(key) {
    return {
        key,
        builtIn: builtInKeys.has(key),
        custom: activeGame.customManaSymbols.customColor(key)
    };
}

export default function coloredAsset(ctx, key, pathFor) {
    const color = describeColor(key);
    const Strategy = strategies.find(strategy => strategy.matches(color));
    return new Strategy(ctx, color, pathFor).resolve();
}
