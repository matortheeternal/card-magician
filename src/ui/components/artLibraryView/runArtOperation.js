import * as progress from '../../systems/progressSystem.js';
import { imageCountLabel } from '../artBrowser/imageCountLabel.js';

const L = localize('art-library-view');

function reportResult({ done, failed }, doneMessage) {
    if (failed.length) {
        const failures = imageCountLabel(failed.length);
        toast.warning(L`${failures} could not be changed: ${failed[0].error.message}`);
    }
    if (done.length) toast.success(doneMessage(done.length));
}

export async function runArtOperation(operation, { title, doneMessage }) {
    const result = await progress.run({ title }, async reporter => {
        reporter.setMax(operation.items.length);
        return operation.execute(() => reporter.increment());
    });
    reportResult(result, doneMessage);
    return result;
}
