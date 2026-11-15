import Command from '../Command.js';
import DeviceStore from '../../auth/DeviceStore.js';

export default class RevokeCommand extends Command {
    static command = 'revoke';
    static usage = '<device-id>';
    static summary = 'Revoke a paired device';

    async run() {
        const [id] = this.positionals;
        if (!id) throw new Error('Usage: revoke <device-id>');
        const removed = await new DeviceStore(this.paths.devices).revoke(id);
        console.log(removed ? `Revoked ${id}.` : `No device with ID ${id}.`);
    }
}
