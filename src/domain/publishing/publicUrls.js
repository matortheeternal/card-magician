const TRAILING_SLASHES = /\/+$/;
const LEADING_SLASHES = /^\/+/;
const NON_SLUG_CHARS = /[^a-z0-9-]+/g;
const EDGE_HYPHENS = /^-+|-+$/g;

export function trimSlashes(value) {
    return String(value ?? '').trim().replace(TRAILING_SLASHES, '');
}

export function joinUrl(base, ...segments) {
    const cleanBase = trimSlashes(base);
    if (!cleanBase) return '';
    const cleanSegments = segments
        .map(segment => String(segment ?? '').trim()
            .replace(LEADING_SLASHES, '')
            .replace(TRAILING_SLASHES, ''))
        .filter(Boolean);
    return [cleanBase, ...cleanSegments].join('/');
}

export function slugifyName(value, fallback = 'set') {
    const slug = String(value ?? '').toLowerCase()
        .replace(NON_SLUG_CHARS, '-')
        .replace(EDGE_HYPHENS, '');
    return slug || fallback;
}

function buildUrlsFromDistBase(distBase) {
    const dist = trimSlashes(distBase);
    if (!dist) return null;
    return {
        dist,
        images: joinUrl(dist, 'images'),
        tts: joinUrl(dist, 'tts'),
        web: joinUrl(dist, 'web')
    };
}

function resolveNetlifyDistUrl(config, project) {
    if (config.siteUrl) return trimSlashes(config.siteUrl);
    if (!config.siteName) return '';
    const name = slugifyName(config.siteName, slugifyName(project?.setCode));
    return `https://${name}.netlify.app`;
}

function resolveCloudflarePagesDistUrl(config, project) {
    if (config.siteUrl) return trimSlashes(config.siteUrl);
    if (!config.projectName) return '';
    const name = slugifyName(config.projectName, slugifyName(project?.setCode));
    return `https://${name}.pages.dev`;
}

function resolveGitHubPagesDistUrl(config) {
    if (config.customBaseUrl) return trimSlashes(config.customBaseUrl);
    if (!config.owner || !config.repo) return '';
    const host = `https://${config.owner}.github.io`;
    const expectedUserRepo = `${config.owner.toLowerCase()}.github.io`;
    const isUserSite = config.repo.toLowerCase() === expectedUserRepo;
    const root = isUserSite ? host : joinUrl(host, config.repo);
    return config.subpath ? joinUrl(root, config.subpath) : root;
}

function resolveCustomDistUrl(config) {
    return trimSlashes(config.baseUrl);
}

const HOST_URL_RESOLVERS = {
    'netlify': resolveNetlifyDistUrl,
    'cloudflare-pages': resolveCloudflarePagesDistUrl,
    'github-pages': resolveGitHubPagesDistUrl,
    'custom-url': resolveCustomDistUrl
};

export function resolvePublicUrls(publishingConfig, project) {
    const hostConfig = publishingConfig?.assetHost;
    if (!hostConfig?.type) return null;
    const resolver = HOST_URL_RESOLVERS[hostConfig.type];
    if (!resolver) return null;
    return buildUrlsFromDistBase(resolver(hostConfig, project));
}
