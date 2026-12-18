// Generates the dark and light M15 watermark spotlights from the standard
// ones: each standard spotlight is a single color, and its dark and light
// versions are that color moved part of the way toward black or white.
//
//   node tasks/gfx/makeWatermarkSpotlights.js
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

const folder = 'extensions/cardparts/magic/M15/Watermark/assets/spotlight';
const styles = {
    dark: channel => channel * (1 - 0.35),
    light: channel => channel + (255 - channel) * 0.5
};

const SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const PALETTE = 3;
const CHANNELS = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };

function readChunks(buffer) {
    const chunks = [];
    for (let offset = SIGNATURE.length; offset < buffer.length;) {
        const length = buffer.readUInt32BE(offset);
        const type = buffer.toString('ascii', offset + 4, offset + 8);
        chunks.push({ type, data: buffer.subarray(offset + 8, offset + 8 + length) });
        offset += length + 12;
    }
    return chunks;
}

function paeth(a, b, c) {
    const p = a + b - c;
    const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
    if (pa <= pb && pa <= pc) return a;
    return pb <= pc ? b : c;
}

function unfilter(raw, width, height, rowBytes, bpp) {
    const rows = [];
    let previous = Buffer.alloc(rowBytes);
    for (let y = 0; y < height; y++) {
        const start = y * (rowBytes + 1);
        const filter = raw[start];
        const row = Buffer.from(raw.subarray(start + 1, start + 1 + rowBytes));
        for (let i = 0; i < rowBytes; i++) {
            const left = i >= bpp ? row[i - bpp] : 0;
            const up = previous[i];
            const upLeft = i >= bpp ? previous[i - bpp] : 0;
            const average = (left + up) >> 1;
            const predictor = [0, left, up, average, paeth(left, up, upLeft)][filter];
            row[i] = (row[i] + predictor) & 0xff;
        }
        rows.push(row);
        previous = row;
    }
    return rows;
}

// RGB of pixel x of an unfiltered row.
function pixelColor(row, x, { colorType, depth, channels, palette }) {
    if (colorType !== PALETTE) return row.subarray(x * channels, x * channels + 3);
    const bit = x * depth;
    const mask = (1 << depth) - 1;
    const index = (row[bit >> 3] >> (8 - depth - (bit & 7))) & mask;
    return palette.subarray(index * 3, index * 3 + 3);
}

// Average color of a non-interlaced PNG with 8-bit channels or a palette.
function averageColor(file) {
    const chunks = readChunks(fs.readFileSync(file));
    const header = chunks.find(chunk => chunk.type === 'IHDR').data;
    const width = header.readUInt32BE(0);
    const height = header.readUInt32BE(4);
    const depth = header[8];
    const colorType = header[9];
    const palette = chunks.find(chunk => chunk.type === 'PLTE')?.data;
    const channels = CHANNELS[colorType];
    const rowBytes = Math.ceil(width * channels * depth / 8);
    const bpp = Math.max(1, channels * depth / 8);
    const idatChunks = chunks.filter(chunk => chunk.type === 'IDAT');
    const idat = Buffer.concat(idatChunks.map(chunk => chunk.data));
    const rows = unfilter(zlib.inflateSync(idat), width, height, rowBytes, bpp);

    const pixel = { colorType, depth, channels, palette };
    const sums = [0, 0, 0];
    for (const row of rows) {
        for (let x = 0; x < width; x++) {
            const rgb = pixelColor(row, x, pixel);
            sums.forEach((sum, c) => { sums[c] = sum + rgb[c]; });
        }
    }
    return { width, height, color: sums.map(sum => sum / (width * height)) };
}

function chunk(type, data) {
    const length = Buffer.alloc(4);
    length.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(zlib.crc32(body));
    return Buffer.concat([length, body, crc]);
}

function writeSolid(file, width, height, color) {
    const header = Buffer.alloc(13);
    header.writeUInt32BE(width, 0);
    header.writeUInt32BE(height, 4);
    header[8] = 8;
    header[9] = 2;
    const row = Buffer.alloc(1 + width * 3);
    for (let x = 0; x < width; x++)
        color.forEach((channel, c) => { row[1 + x * 3 + c] = Math.round(channel); });
    const raw = Buffer.concat(Array.from({ length: height }, () => row));
    fs.writeFileSync(file, Buffer.concat([
        SIGNATURE,
        chunk('IHDR', header),
        chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
        chunk('IEND', Buffer.alloc(0))
    ]));
}

const files = fs.readdirSync(folder).filter(file => file.endsWith('.png'));
for (const [style, shade] of Object.entries(styles)) {
    fs.mkdirSync(path.join(folder, style), { recursive: true });
    for (const file of files) {
        const { width, height, color } = averageColor(path.join(folder, file));
        writeSolid(path.join(folder, style, file), width, height, color.map(shade));
    }
    console.log(`Wrote ${files.length} ${style} spotlights to ${folder}/${style}`);
}
