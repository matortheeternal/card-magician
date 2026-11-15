import ClientChannel from './ClientChannel.js';
import DeviceMounts from './DeviceMounts.js';

export default class SessionRegistry {
    #mounts = new Map();
    #channels = new Map();

    mounts(deviceId) {
        if (!this.#mounts.has(deviceId)) this.#mounts.set(deviceId, new DeviceMounts());
        return this.#mounts.get(deviceId);
    }

    channel(deviceId, clientId) {
        const key = `${deviceId}:${clientId}`;
        if (this.#channels.has(key)) return this.#channels.get(key);
        const channel = new ClientChannel(() => this.#channels.delete(key));
        this.#channels.set(key, channel);
        return channel;
    }

    closeDevice(deviceId) {
        this.#mounts.delete(deviceId);
        for (const [key, channel] of this.#channels)
            if (key.startsWith(`${deviceId}:`)) channel.close();
    }

    closeAll() {
        for (const channel of [...this.#channels.values()]) channel.close();
        this.#mounts.clear();
    }
}
