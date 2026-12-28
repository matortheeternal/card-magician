import { imageCountLabel } from '../../components/artBrowser/imageCountLabel.js';

const L = localize('art-courier');

function reportAdded(added, root) {
    if (!added.length) return;
    if (added.length === 1) {
        const [{ asset }] = added;
        return toast.success(L`Collected ${asset.filename} into ${root.name}.`);
    }
    const images = imageCountLabel(added.length);
    toast.success(L`Collected ${images} from Art Courier into ${root.name}.`);
}

function reportDuplicates(duplicates) {
    if (!duplicates.length) return;
    const images = imageCountLabel(duplicates.length);
    toast.info(L`${images} from Art Courier were already in the library.`);
}

function reportFailures(failures) {
    if (!failures.length) return;
    const images = imageCountLabel(failures.length);
    toast.warning(L`${images} from Art Courier could not be collected.`);
}

export function reportCollected(results, root) {
    reportAdded(results.filter(result => result.isDuplicate === false), root);
    reportDuplicates(results.filter(result => result.isDuplicate));
    reportFailures(results.filter(result => result.failed));
}

export function reportWaiting(count) {
    const images = imageCountLabel(count);
    toast.info(L`${images} from Art Courier are waiting for a primary art folder.`);
}
