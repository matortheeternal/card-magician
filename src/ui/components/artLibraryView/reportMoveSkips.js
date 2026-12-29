import { imageCountLabel } from '../artBrowser/imageCountLabel.js';

const L = localize('art-library-view');

function countReason(skipped, reason) {
    return skipped.filter(skip => skip.reason === reason).length;
}

function reportDuplicates(count) {
    if (!count) return;
    const images = imageCountLabel(count);
    toast.info(L`${images} were already in the library. Their copies went to the trash.`);
}

function reportOffline(count) {
    if (!count) return;
    const images = imageCountLabel(count);
    toast.warning(L`${images} could not be moved because a folder is unavailable.`);
}

export function reportMoveSkips(skipped) {
    reportDuplicates(countReason(skipped, 'duplicate'));
    reportOffline(countReason(skipped, 'offline'));
}
