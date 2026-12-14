const DEVICE_CODE_URL = 'https://github.com/login/device/code';
const ACCESS_TOKEN_URL = 'https://github.com/login/oauth/access_token';
const USER_URL = 'https://api.github.com/user';
const DEFAULT_SCOPE = 'repo workflow';
const DEFAULT_CLIENT_ID = process.env.CARD_MAGICIAN_GITHUB_CLIENT_ID || '';

async function postForm(url, body, fetchImpl) {
    const response = await fetchImpl(url, {
        method: 'POST',
        headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: new URLSearchParams(body).toString()
    });
    const data = await response.json();
    if (!response.ok) {
        const message = data.error_description || data.error;
        throw new Error(message || `GitHub HTTP ${response.status}`);
    }
    return data;
}

function interpretPollResponse(data) {
    if (data.access_token)
        return { status: 'authorized', token: data.access_token };
    if (data.error === 'authorization_pending')
        return { status: 'pending' };
    if (data.error === 'slow_down')
        return { status: 'slow_down', interval: Number(data.interval) || 10 };
    const message = data.error_description || data.error;
    throw new Error(message || 'GitHub authorization failed.');
}

export async function startGitHubDeviceFlow({
    clientId = DEFAULT_CLIENT_ID,
    scope = DEFAULT_SCOPE,
    fetchImpl = fetch
} = {}) {
    if (!clientId)
        throw new Error('GitHub OAuth Client ID is not configured.');
    const data = await postForm(
        DEVICE_CODE_URL,
        { client_id: clientId, scope },
        fetchImpl
    );
    return {
        deviceCode: data.device_code,
        userCode: data.user_code,
        verificationUri: data.verification_uri,
        expiresIn: Number(data.expires_in) || 900,
        interval: Number(data.interval) || 5
    };
}

export async function pollGitHubDeviceToken({
    clientId = DEFAULT_CLIENT_ID,
    deviceCode,
    fetchImpl = fetch
}) {
    if (!clientId)
        throw new Error('GitHub OAuth Client ID is not configured.');
    const data = await postForm(ACCESS_TOKEN_URL, {
        client_id: clientId,
        device_code: deviceCode,
        grant_type: 'urn:ietf:params:oauth:grant-type:device_code'
    }, fetchImpl);
    return interpretPollResponse(data);
}

export async function verifyGitHubToken(token, { fetchImpl = fetch } = {}) {
    const response = await fetchImpl(USER_URL, {
        headers: {
            'Accept': 'application/vnd.github+json',
            'Authorization': `Bearer ${token}`,
            'User-Agent': 'card-magician'
        }
    });
    if (!response.ok)
        throw new Error(`GitHub authentication failed (HTTP ${response.status}).`);
    const user = await response.json();
    return {
        username: user.login,
        displayName: user.name || user.login,
        avatarUrl: user.avatar_url || '',
        accountId: String(user.id)
    };
}
