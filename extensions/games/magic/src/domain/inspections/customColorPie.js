const TIER_NAMES = ['primary', 'secondary', 'tertiary'];
const DEFAULT_CUSTOM_TIER = 'none';

function tierFromPie(pie, inspectionId) {
    const tiers = pie?.tiers;
    if (!tiers) return DEFAULT_CUSTOM_TIER;
    for (const name of TIER_NAMES)
        if (tiers[name]?.includes(inspectionId)) return name;
    return DEFAULT_CUSTOM_TIER;
}

function normalizeException(entry) {
    if (typeof entry === 'string') return { condition: entry };
    return entry;
}

function sameCondition(left, right) {
    const keys = new Set([...Object.keys(left), ...Object.keys(right)]);
    keys.delete('colors');
    keys.delete('title');
    keys.delete('cites');
    for (const key of keys)
        if (left[key] !== right[key]) return false;
    return true;
}

function addExceptionColor(exceptions, entry, colorId) {
    const normalized = normalizeException(entry);
    const existing = exceptions.find(item => sameCondition(item, normalized));
    if (existing) {
        if (!existing.colors.includes(colorId)) existing.colors.push(colorId);
        return;
    }
    exceptions.push({ ...normalized, colors: [colorId] });
}

export function pieCustomColors() {
    const colors = activeGame.customManaSymbols?.customColors ?? [];
    return colors.filter(color => color.checksColorPie);
}

export function customColorTiersFor(inspectionId, colors = pieCustomColors()) {
    const entries = colors.map(color => [color.id, tierFromPie(color.pie, inspectionId)]);
    return Object.fromEntries(entries);
}

export function customColorExceptionsFor(inspection, colors = pieCustomColors()) {
    const base = (inspection.exceptions ?? []).map(item => ({
        ...item,
        colors: [...(item.colors ?? [])]
    }));
    let changed = false;
    for (const color of colors) {
        const entries = color.pie?.exceptions?.[inspection.id];
        if (!entries?.length) continue;
        changed = true;
        for (const entry of entries) addExceptionColor(base, entry, color.id);
    }
    return changed ? base : null;
}

export function withCustomColorDefaults(inspection, colors = pieCustomColors()) {
    if (!inspection?.tiers || !colors.length) return inspection;
    const tiers = { ...inspection.tiers, ...customColorTiersFor(inspection.id, colors) };
    const exceptions = customColorExceptionsFor(inspection, colors)
        ?? inspection.exceptions;
    return { ...inspection, tiers, exceptions };
}

export function mergePieOverrides(
    inspections, projectOverrides = {}, colors = pieCustomColors()
) {
    if (!colors.length) return projectOverrides;
    const merged = { ...projectOverrides };
    for (const inspection of inspections) {
        const override = projectOverrides[inspection.id] ?? {};
        const tiers = {
            ...customColorTiersFor(inspection.id, colors),
            ...override.tiers
        };
        const defaultExceptions = override.exceptions
            ? null
            : customColorExceptionsFor(inspection, colors);
        merged[inspection.id] = {
            ...override,
            tiers,
            ...(defaultExceptions ? { exceptions: defaultExceptions } : {})
        };
    }
    return merged;
}
