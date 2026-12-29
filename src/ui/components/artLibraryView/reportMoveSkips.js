import { imageCountLabel } from '../artBrowser/imageCountLabel.js';

const L = localize('art-library-view');

function countReason(skipped, reason) {
    return skipped.filter(skip => skip.reason === reason).length;
}

function reportOffline(count) {
    if (!count) return;
    const images = imageCountLabel(count);
    toast.warning(L`${images} could not be moved because a folder is unavailable.`);
}

export function reportMoveSkips(skipped) {
    reportOffline(countReason(skipped, 'offline'));
}
