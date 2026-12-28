const WORKER_URL = '/js/workers/refinePopmask.worker.js';

export function refineInWorker(request) {
    const worker = new Worker(WORKER_URL);
    return new Promise((resolve, reject) => {
        worker.onmessage = ({ data }) => {
            worker.terminate();
            if (data.error) {
                reject(new Error(data.error));
                return;
            }
            resolve(data.refined);
        };
        worker.onerror = event => {
            worker.terminate();
            reject(new Error(event.message ?? 'Refine worker failed'));
        };
        worker.postMessage(request, [request.alpha.buffer]);
    });
}
