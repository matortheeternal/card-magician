import { refinePopmask } from './refinePopmask.js';

self.onmessage = ({ data }) => {
    try {
        const refined = refinePopmask(data.pixels, data.alpha, data.width, data.height);
        self.postMessage({ refined }, [refined.buffer]);
    } catch (error) {
        self.postMessage({ error: error.message });
    }
};
