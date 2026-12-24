import thirdPartyNotices from '@third-party-notices';

let texts;

function decodeBase64(base64) {
    return Uint8Array.from(atob(base64), character => character.charCodeAt(0));
}

async function inflate(base64) {
    const stream = new Blob([decodeBase64(base64)]).stream()
        .pipeThrough(new DecompressionStream('deflate-raw'));
    return JSON.parse(await new Response(stream).text());
}

export const thirdPartyPackages = thirdPartyNotices.packages;

export async function thirdPartyLicense(index) {
    texts ??= inflate(thirdPartyNotices.licenses);
    return (await texts)[index];
}
