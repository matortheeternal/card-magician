const HASH_WIDTH = 9;
const HASH_HEIGHT = 8;
const NIBBLE = /.{4}/g;
const LUMA = [0.299, 0.587, 0.114];

export function lumaValues(rgba) {
    const values = [];
    for (let index = 0; index < rgba.length; index += 4) {
        const [r, g, b] = rgba.subarray(index, index + 3);
        values.push(r * LUMA[0] + g * LUMA[1] + b * LUMA[2]);
    }
    return values;
}

export function differenceHash(luma) {
    let bits = '';
    for (let y = 0; y < HASH_HEIGHT; y++) {
        for (let x = 0; x < HASH_WIDTH - 1; x++) {
            const index = y * HASH_WIDTH + x;
            bits += luma[index + 1] > luma[index] ? '1' : '0';
        }
    }
    return bits.match(NIBBLE).map(nibble => parseInt(nibble, 2).toString(16)).join('');
}

function centerSquare({ width, height }) {
    const side = Math.min(width, height);
    return [Math.floor((width - side) / 2), Math.floor((height - side) / 2), side, side];
}

async function hashRegion(image, region) {
    const small = await createImageBitmap(image, ...region, {
        resizeWidth: HASH_WIDTH, resizeHeight: HASH_HEIGHT, resizeQuality: 'high'
    });
    const canvas = new OffscreenCanvas(HASH_WIDTH, HASH_HEIGHT);
    const context = canvas.getContext('2d');
    context.fillStyle = '#fff';
    context.fillRect(0, 0, HASH_WIDTH, HASH_HEIGHT);
    context.drawImage(small, 0, 0);
    small.close();
    const { data } = context.getImageData(0, 0, HASH_WIDTH, HASH_HEIGHT);
    return differenceHash(lumaValues(data));
}

export async function perceptualHashes(image) {
    return {
        perceptualHash: await hashRegion(image, [0, 0, image.width, image.height]),
        centerHash: await hashRegion(image, centerSquare(image))
    };
}
