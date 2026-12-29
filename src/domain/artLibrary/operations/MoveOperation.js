import platform from '../../../shared/platformAdapter.js';
import LibraryOperation from './LibraryOperation.js';
import DuplicateInboxMove from './moves/DuplicateInboxMove.js';
import FileMove from './moves/FileMove.js';

const MOVES = [
    DuplicateInboxMove,
    FileMove
];

function moveFor(context) {
    for (const Move of MOVES) {
        const match = Move.recognize(context);
        if (match) return new Move(context, match);
    }
    return null;
}

export default class MoveOperation extends LibraryOperation {
    constructor(library, root) {
        super(library);
        this.root = root;
    }

    skipReason(asset) {
        if (asset.root === this.root) return 'unchanged';
        if (this.root.isOffline || asset.root.isOffline) return 'offline';
        return null;
    }

    async apply({ asset }) {
        const hash = asset.hash ?? await platform.hashFile(await asset.filePath());
        const context = { library: this.library, asset, root: this.root, hash };
        return moveFor(context).apply();
    }
}
