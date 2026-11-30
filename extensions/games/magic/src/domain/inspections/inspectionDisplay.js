export const IN_EDITOR_AND_SCAN = 'editor-and-scan';
export const IN_SCAN_ONLY = 'scan-only';
export const LEGACY_UNDERLINE_KEY = 'highlightUnrecognizedRules';

const UNRECOGNIZED_TEXT = 'unrecognized-text';

export function defaultDisplay(id, config) {
    if (id !== UNRECOGNIZED_TEXT || config?.get(LEGACY_UNDERLINE_KEY))
        return IN_EDITOR_AND_SCAN;
    return IN_SCAN_ONLY;
}
