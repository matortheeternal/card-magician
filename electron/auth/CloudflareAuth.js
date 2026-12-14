const ACCOUNTS_URL = 'https://api.cloudflare.com/client/v4/accounts';
const TOKEN_DEEP_LINK = 'https://dash.cloudflare.com/profile/api-tokens'
    + '?permissionGroupKeys=%5B%7B%22key%22%3A%22pages%22%2C%22type%22%3A%22edit%22%7D%5D'
    + '&name=Card%20Magician%20Pages';

export function getCloudflareTokenUrl() {
    return TOKEN_DEEP_LINK;
}

export async function verifyCloudflareToken(token, { fetchImpl = fetch } = {}) {
    const response = await fetchImpl(ACCOUNTS_URL, {
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        }
    });
    const payload = await response.json();
    if (!response.ok || !payload.success) {
        const message = payload.errors?.[0]?.message
            || `Cloudflare HTTP ${response.status}`;
        throw new Error(`Cloudflare authentication failed: ${message}`);
    }
    const account = payload.result?.[0];
    if (!account)
        throw new Error('No Cloudflare account found for this API token.');
    return {
        username: account.name,
        displayName: account.name,
        avatarUrl: '',
        accountId: account.id
    };
}
