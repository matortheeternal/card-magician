import { resolvePublicUrls } from '../publishing/publicUrls.js';

function shouldApplyUrl(config, option, urls) {
    if (!option.urlRole || !urls[option.urlRole]) return false;
    const isManual = Boolean(config?.__customUrls?.[option.id]);
    return !(isManual && config[option.id]);
}

export function resolveExporterConfig(ExporterClass, rawConfig, project) {
    const config = { ...(rawConfig || {}) };
    const urls = resolvePublicUrls(project?.publishing, project);
    if (!urls) return config;

    for (const option of ExporterClass?.options || []) {
        if (!shouldApplyUrl(config, option, urls)) continue;
        config[option.id] = urls[option.urlRole];
    }

    if (urls.images && !config.imageBaseUrl)
        config.imageBaseUrl = urls.images;
    return config;
}
