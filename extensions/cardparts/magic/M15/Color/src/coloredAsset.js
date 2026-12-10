import BuiltInColoredAsset from './BuiltInColoredAsset.js';

const strategies = [
    BuiltInColoredAsset
];

export default function coloredAsset(ctx, key, pathFor) {
    const Strategy = strategies.find(strategy => strategy.matches(key));
    return new Strategy(ctx, key, pathFor).resolve();
}
