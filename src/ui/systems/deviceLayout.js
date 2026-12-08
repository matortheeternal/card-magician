const COMPACT_QUERY = '(max-width: 1000px)';

function useMobileLayout() {
    return window.innerWidth <= 900
        && window.matchMedia('(hover: none)').matches
        && window.matchMedia('(pointer: coarse)').matches;
}

function useCompactLayout() {
    return !useMobileLayout() && window.matchMedia(COMPACT_QUERY).matches;
}

export function applyDeviceLayout() {
    const classToAdd = useMobileLayout() ? 'layout-mobile' : 'layout-desktop';
    const classToRemove = useMobileLayout() ? 'layout-desktop' : 'layout-mobile';
    document.body.classList.add(classToAdd);
    document.body.classList.remove(classToRemove);
    document.body.classList.toggle('layout-compact', useCompactLayout());
}
