const API_BASE = 'https://api.github.com';

function buildRequestOptions(token, method, body) {
    const headers = {
        'Accept': 'application/vnd.github+json',
        'Authorization': `Bearer ${token}`,
        'User-Agent': 'card-magician'
    };
    const options = { method, headers };
    if (body === null) return options;
    headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
    return options;
}

async function parseResponseBody(response) {
    if (response.status === 204) return null;
    const text = await response.text();
    return text ? JSON.parse(text) : null;
}

function assertGitHubOk(response, data) {
    if (response.ok) return;
    throw new Error(data?.message || `GitHub API HTTP ${response.status}`);
}

async function githubRequest(token, endpoint, config = {}) {
    const fetchImpl = config.fetchImpl || fetch;
    const method = config.method || 'GET';
    const options = buildRequestOptions(token, method, config.body ?? null);
    const response = await fetchImpl(`${API_BASE}${endpoint}`, options);
    if (config.allowNotFound && response.status === 404) return null;
    const data = await parseResponseBody(response);
    assertGitHubOk(response, data);
    return data;
}

export function createRepoFromTemplate(token, {
    templateOwner = 'matortheeternal',
    templateRepo = 'card-yard',
    name,
    description = 'Custom card sets powered by Card Magician',
    fetchImpl = fetch
}) {
    return githubRequest(
        token,
        `/repos/${templateOwner}/${templateRepo}/generate`,
        {
            method: 'POST',
            body: { name, description, private: false },
            fetchImpl
        }
    );
}

export async function enableGitHubPages(token, owner, repo, {
    buildType = 'workflow',
    fetchImpl = fetch
} = {}) {
    try {
        return await githubRequest(token, `/repos/${owner}/${repo}/pages`, {
            method: 'POST',
            body: { build_type: buildType },
            fetchImpl
        });
    } catch (error) {
        if (error.message.includes('already')) return null;
        throw error;
    }
}

export async function getRepoFile(token, owner, repo, filePath, options = {}) {
    const { fetchImpl = fetch } = options;
    const endpoint = `/repos/${owner}/${repo}/contents/${filePath}`;
    const data = await githubRequest(token, endpoint, {
        allowNotFound: true,
        fetchImpl
    });
    if (!data?.content) return null;
    return {
        sha: data.sha,
        content: Buffer.from(data.content, 'base64').toString('utf8')
    };
}

export function putRepoFile(token, owner, repo, filePath, {
    content,
    message,
    sha = null,
    fetchImpl = fetch
}) {
    const body = {
        message,
        content: Buffer.from(content, 'utf8').toString('base64')
    };
    if (sha) body.sha = sha;
    return githubRequest(token, `/repos/${owner}/${repo}/contents/${filePath}`, {
        method: 'PUT',
        body,
        fetchImpl
    });
}

export function triggerRepositoryDispatch(token, owner, repo, eventType = 'set-updated', {
    clientPayload = {},
    fetchImpl = fetch
} = {}) {
    return githubRequest(token, `/repos/${owner}/${repo}/dispatches`, {
        method: 'POST',
        body: { event_type: eventType, client_payload: clientPayload },
        fetchImpl
    });
}

export async function getLatestWorkflowRun(token, owner, repo, options = {}) {
    const { fetchImpl = fetch } = options;
    const data = await githubRequest(
        token,
        `/repos/${owner}/${repo}/actions/runs?per_page=1`,
        { fetchImpl }
    );
    const run = data?.workflow_runs?.[0];
    if (!run) return null;
    return {
        id: run.id,
        status: run.status,
        conclusion: run.conclusion,
        url: run.html_url
    };
}
