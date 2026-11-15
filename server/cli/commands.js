import StartCommand from './commands/StartCommand.js';
import PairCommand from './commands/PairCommand.js';
import DevicesCommand from './commands/DevicesCommand.js';
import RevokeCommand from './commands/RevokeCommand.js';
import ShareCommand from './commands/ShareCommand.js';
import UnshareCommand from './commands/UnshareCommand.js';

export const commands = [
    StartCommand,
    PairCommand,
    DevicesCommand,
    RevokeCommand,
    ShareCommand,
    UnshareCommand
];

export function findCommand(name) {
    return commands.find(Command => Command.command === name);
}
