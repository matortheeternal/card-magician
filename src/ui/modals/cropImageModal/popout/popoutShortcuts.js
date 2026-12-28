import { maskTools } from './tools/maskTools.js';

const HISTORY_KEYS = ['z', 'y'];

function isTyping(event) {
    return event.composedPath().some(element => element.matches?.('input, textarea'));
}

function shortcutsFor(editor) {
    return {
        z: event => (event.shiftKey ? editor.redo() : editor.undo()),
        y: () => editor.redo(),
        q: () => editor.toggleTint(),
        r: () => editor.refine(),
        f: () => editor.feather(),
        '[': () => editor.resizeBrush(-1),
        ']': () => editor.resizeBrush(1),
        '=': () => editor.zoomIn(),
        '+': () => editor.zoomIn(),
        '-': () => editor.zoomOut(),
        '0': () => editor.zoomToFit(),
        ...Object.fromEntries(maskTools.map(Tool => [
            Tool.hotkey, () => editor.selectTool(Tool.id)
        ]))
    };
}

export function findShortcut(editor, event) {
    if (isTyping(event)) return null;
    const key = event.key.toLowerCase();
    const usesModifier = event.ctrlKey || event.metaKey;
    if (usesModifier !== HISTORY_KEYS.includes(key)) return null;
    return shortcutsFor(editor)[key] ?? null;
}
