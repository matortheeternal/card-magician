import { CreateTokenEffect, Keyword, KeywordActionEffect } from 'oracle-of-pie';

export function mechanicKey(kind, name) {
    return `${kind}:${name.toLowerCase()}`;
}

const MECHANIC_SOURCES = [{
    matches: node => node instanceof Keyword,
    keys: node => [mechanicKey('keywords', node.name)]
}, {
    matches: node => node instanceof KeywordActionEffect,
    keys: node => [mechanicKey('actions', node.action)]
}, {
    matches: node => node instanceof CreateTokenEffect,
    keys: node => node.tokenDefinitions.map(token => mechanicKey('tokens', token.name))
}, {
    matches: node => typeof node.abilityWord === 'string',
    keys: node => [mechanicKey('abilityWords', node.abilityWord)]
}];

function nodeMechanicKeys(node) {
    return MECHANIC_SOURCES.find(source => source.matches(node))?.keys(node) ?? [];
}

export function parsedMechanicKeys(parsed) {
    const pending = [parsed.text];
    const keys = new Set();
    for (const node of pending) {
        for (const key of nodeMechanicKeys(node)) keys.add(key);
        pending.push(...node.children);
    }
    return keys;
}
