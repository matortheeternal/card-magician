import platform from '../../shared/platformAdapter.js';
import { registerPendingSave } from '../../lifecycle.js';
import { appearanceDefaults, normalizeAppearance } from './appearanceOptions.js';

const STORAGE_KEY = 'appearance';
const report = createReporter({ unit: 'Appearance' });
const systemDark = matchMedia('(prefers-color-scheme: dark)');
const save = (() => platform.storeData(STORAGE_KEY, preferences)).debounce(0);

let preferences = appearanceDefaults;

export function getAppearance() {
    return preferences;
}

function applyAppearance() {
    const { scheme, theme, density, contrast, rowColors } = preferences;
    const resolvedSystemScheme = systemDark.matches ? 'dark' : 'light';
    const mode = scheme === 'system' ? resolvedSystemScheme : scheme;
    const { body } = document;
    Object.assign(body.dataset, {
        appearanceScheme: mode, appearanceTheme: theme,
        cardListDensity: density, appearanceContrast: contrast,
        cardRowColors: rowColors
    });
    body.classList.toggle('ltc-theme-dark', mode === 'dark');
    body.classList.toggle('ltc-theme-light', mode === 'light');
    document.documentElement.style.colorScheme = mode;
}

async function syncNativeScheme() {
    await platform.setColorScheme(preferences.scheme)
        .catch(error => report('scheme', error));
    applyAppearance();
}

export async function initializeAppearance() {
    const stored = await platform.getStoredData(STORAGE_KEY)
        .catch(error => report('load', error));
    preferences = normalizeAppearance(stored);
    systemDark.addEventListener('change', applyAppearance);
    registerPendingSave(save);
    await syncNativeScheme();
}

export async function updateAppearance(values) {
    const previousScheme = preferences.scheme;
    preferences = normalizeAppearance({ ...preferences, ...values });
    applyAppearance();
    if (previousScheme !== preferences.scheme) void syncNativeScheme();
    await save();
}
