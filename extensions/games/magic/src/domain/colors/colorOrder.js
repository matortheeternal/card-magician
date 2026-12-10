import { symbolRegistry } from 'mana-scribe';

export function colorKeys() {
    return symbolRegistry.colorKeys.map(key => key.toLowerCase());
}

export function isColorKey(char) {
    return symbolRegistry.colors.has(char.toUpperCase());
}

export function colorIndex(char) {
    const keys = colorKeys();
    const index = keys.indexOf(char.toLowerCase());
    return index < 0 ? keys.length : index;
}
