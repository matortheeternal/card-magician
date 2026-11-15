import { randomUUID } from 'node:crypto';
import JsonFile from '../storage/JsonFile.js';
import { createToken, hashSecret } from './secrets.js';

const LAST_SEEN_INTERVAL = 5 * 60 * 1000;
const MAX_NAME_LENGTH = 60;

function cleanName(name) {
    const text = String(name ?? '').trim().slice(0, MAX_NAME_LENGTH);
    return text || 'Browser';
}

export default class DeviceStore {
    constructor(filename) {
        this.file = new JsonFile(filename, []);
    }

    list() {
        return this.file.read();
    }

    async register(name) {
        const token = createToken();
        const now = Date.now();
        const device = {
            id: randomUUID(), name: cleanName(name), tokenHash: hashSecret(token),
            createdAt: now, lastSeenAt: now
        };
        await this.file.update(devices => [...devices, device]);
        return { device, token };
    }

    async authenticate(token) {
        if (!token) return null;
        const hash = hashSecret(token);
        const device = (await this.list()).find(entry => entry.tokenHash === hash);
        if (!device) return null;
        await this.touch(device);
        return device;
    }

    async touch(device) {
        if (Date.now() - device.lastSeenAt < LAST_SEEN_INTERVAL) return;
        await this.file.update(devices => devices.map(entry => {
            return entry.id === device.id ? { ...entry, lastSeenAt: Date.now() } : entry;
        }));
    }

    async isActive(id) {
        return (await this.list()).some(device => device.id === id);
    }

    async revoke(id) {
        const before = await this.list();
        const devices = await this.file.update(entries => {
            return entries.filter(device => device.id !== id);
        });
        return devices.length !== before.length;
    }
}
