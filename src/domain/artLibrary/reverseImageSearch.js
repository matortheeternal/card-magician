import platform from '../../shared/platformAdapter.js';
import { escapeHTML } from '../../shared/htmlUtils.js';
import { outputFormat } from './operations/imageFormats.js';
import { encodeArtImage, readImageSize } from './operations/encodeArtImage.js';

const L = localize('art-library');
const SEARCH_SIZE = 1600;
const SEARCH_QUALITY = 0.85;
const CHUNK_SIZE = 0x8000;
const LENS_UPLOAD_URL = 'https://lens.google.com/v3/upload?ep=ccm&s=&st=';
const PAGE_FILENAME = 'reverse-image-search.html';

function toBase64(bytes) {
    let binary = '';
    for (let start = 0; start < bytes.length; start += CHUNK_SIZE)
        binary += String.fromCharCode(...bytes.subarray(start, start + CHUNK_SIZE));
    return btoa(binary);
}

export function lensSearchPage(base64) {
    const message = escapeHTML(L`Sending the image to Google Lens…`);
    return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>${message}</title></head>
<body>
<p>${message}</p>
<form id="lens" method="post" enctype="multipart/form-data">
<input type="file" name="encoded_image" id="image" hidden>
</form>
<script>
const binary = atob('${base64}');
const bytes = Uint8Array.from(binary, character => character.charCodeAt(0));
const transfer = new DataTransfer();
transfer.items.add(new File([bytes], 'image.jpg', { type: 'image/jpeg' }));
const form = document.getElementById('lens');
document.getElementById('image').files = transfer.files;
form.action = '${LENS_UPLOAD_URL}' + Date.now();
form.submit();
</script>
</body>
</html>`;
}

function searchSize({ width, height }) {
    const scale = Math.min(1, SEARCH_SIZE / Math.max(width, height));
    return {
        width: Math.max(1, Math.round(width * scale)),
        height: Math.max(1, Math.round(height * scale))
    };
}

async function searchImageBytes(asset) {
    const bytes = await platform.readBinaryFile(await asset.filePath());
    const size = searchSize(await readImageSize(bytes));
    return encodeArtImage(bytes, size, outputFormat('jpeg'), SEARCH_QUALITY);
}

export async function reverseSearchImage(asset) {
    const page = lensSearchPage(toBase64(await searchImageBytes(asset)));
    const folder = await platform.getJoinedPath(appEnvironment.paths.data, 'cache');
    const filename = await platform.getJoinedPath(folder, PAGE_FILENAME);
    await platform.createDirectory(folder);
    await platform.writeFile(filename, page);
    await platform.sysopen(filename);
}
