import { openModal } from '../modals/modalManager.js';

const progressEndpoints = [];

export function registerProgressEndpoint(progressEndpoint) {
    progressEndpoints.push(progressEndpoint);
    return () => progressEndpoints.remove(progressEndpoint);
}

export function setStatus(status) {
    progressEndpoints.forEach(endpoint => {
        endpoint.setStatus(status);
    });
}

export function setOperation(operation) {
    progressEndpoints.forEach(endpoint => {
        endpoint.setOperation(operation);
    });
}

export function setMax(max) {
    progressEndpoints.forEach(endpoint => {
        endpoint.setMax(max);
    });
}

export function setRemaining(remaining) {
    progressEndpoints.forEach(endpoint => {
        endpoint.setRemaining?.(remaining);
    });
}

export function increment(value = 1) {
    progressEndpoints.forEach(endpoint => {
        endpoint.incrementProgress(value);
    });
}

export function setTitle(title) {
    progressEndpoints.forEach(endpoint => {
        endpoint.setTitle(title);
    });
}

export function complete() {
    progressEndpoints.forEach(endpoint => {
        endpoint.complete();
    });
}

export function onError(error) {
    progressEndpoints.forEach(endpoint => {
        endpoint.onError(error);
    });
}

export function cancelled(title) {
    progressEndpoints.forEach(endpoint => {
        endpoint.cancelled?.(title);
    });
}

function nextPaint() {
    return new Promise(resolve => {
        requestAnimationFrame(() => setTimeout(resolve, 0));
    });
}

export async function run(options, work) {
    openModal('cm-progress-modal', {
        autoclose: true,
        capturesHotkeys: true,
        ...options
    });
    await nextPaint();
    try {
        const result = await work(progressApi);
        complete();
        return result;
    } catch (error) {
        onError(error);
        throw error;
    }
}

const progressApi = {
    run,
    setStatus,
    setOperation,
    setMax,
    setRemaining,
    increment,
    setTitle,
    complete,
    onError,
    cancelled
};

window.progress = progressApi;
