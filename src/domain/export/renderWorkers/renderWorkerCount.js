// Starting a render worker takes a few seconds, so each one should have at
// least this many card faces to render.
export const FACES_PER_WORKER = 24;

// Roughly what a render worker uses while exporting, and what to leave free
// for everything else.
export const WORKER_MEMORY = 600 * 1024 ** 2;
export const RESERVED_MEMORY = 1024 ** 3;

// The most workers the automatic setting starts. Past this, the GPU process
// and the disk become the limit.
export const MAX_AUTO_WORKERS = 6;

export const RENDER_WORKER_SETTINGS = ['auto', 'off', '1', '2', '3', '4', '6', '8'];

/**
 * Decides how many render workers an export uses, besides the main window.
 *
 * Each render worker is a renderer process, and the main window renders too,
 * so the automatic setting leaves about half the logical processors (the
 * hyperthreads, and room for each window's encoding threads and the GPU
 * process) and enough memory free. A fixed setting is used as given. Either
 * way, small exports use fewer workers, or none.
 *
 * @param {object} options
 * @param {string} options.setting - One of RENDER_WORKER_SETTINGS.
 * @param {number} options.faces - Card faces the export renders.
 * @param {number} options.cpus - Logical processors.
 * @param {number} options.freeMemory - Free memory, in bytes.
 * @returns {number}
 */
export function chooseRenderWorkerCount({ setting, faces, cpus, freeMemory }) {
    if (setting === 'off') return 0;
    const byFaces = Math.floor(faces / FACES_PER_WORKER);
    const fixed = Number.parseInt(setting, 10);
    if (Number.isInteger(fixed)) return Math.max(0, Math.min(fixed, byFaces));
    const byCpus = Math.floor(cpus / 2) - 1;
    const byMemory = Math.floor((freeMemory - RESERVED_MEMORY) / WORKER_MEMORY);
    const count = Math.min(byFaces, byCpus, byMemory, MAX_AUTO_WORKERS);
    return Math.max(0, count);
}
