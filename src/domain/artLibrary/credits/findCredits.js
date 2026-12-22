import { METADATA_FIELDS } from '../ArtAsset.js';

function canFill(asset, field, credits, overwrite) {
    return !credits[field] && (overwrite || !asset[field]);
}

function fill(proposal, found, rule, overwrite) {
    for (const field of METADATA_FIELDS) {
        const value = found[field]?.trim();
        const { asset, credits } = proposal;
        if (!value || !canFill(asset, field, credits, overwrite)) continue;
        proposal.credits[field] = value;
        proposal.sources[field] = rule;
    }
}

function withoutUnchanged(proposal) {
    for (const field of Object.keys(proposal.credits)) {
        if (proposal.credits[field] !== proposal.asset[field]) continue;
        delete proposal.credits[field];
        delete proposal.sources[field];
    }
    return proposal;
}

function propose(asset, rules, context) {
    const proposal = { asset, credits: {}, sources: {} };
    for (const rule of rules) {
        const found = rule.match(asset.stem, context);
        if (found) fill(proposal, found, rule, context.overwrite);
    }
    return withoutUnchanged(proposal);
}

export function findCredits(assets, rules, context) {
    return assets.map(asset => propose(asset, rules, context))
        .filter(proposal => Object.keys(proposal.credits).length);
}
