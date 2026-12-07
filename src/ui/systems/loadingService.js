const loadingContainer = document.querySelector('.loading-container');

export function showLoading() {
    loadingContainer.innerHTML = '<cm-loader></cm-loader>';
    loadingContainer.hidden = false;
}

export function showLoadingError() {
    loadingContainer.querySelector('cm-loader').showError();
}

export function hideLoading() {
    loadingContainer.innerHTML = '';
    loadingContainer.hidden = true;
}
