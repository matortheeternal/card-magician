import Command from '../Command.js';
import DeviceStore from '../../auth/DeviceStore.js';

function formatDate(time) {
    return new Date(time).toLocaleString();
}

export default class DevicesCommand extends Command {
    static command = 'devices';
    static summary = 'List paired devices';

    async run() {
        const devices = await new DeviceStore(this.paths.devices).list();
        if (!devices.length) return console.log('No paired devices.');
        for (const device of devices) {
            const paired = formatDate(device.createdAt);
            const seen = formatDate(device.lastSeenAt);
            console.log(`${device.id}  ${device.name}`);
            console.log(`    paired ${paired}, last seen ${seen}`);
        }
    }
}
