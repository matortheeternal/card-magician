import EighthWalkerImporter from './EighthWalkerImporter.js';

export default class EighthTallWalkerImporter extends EighthWalkerImporter {
    static expectedStylesheet = 'new-planeswalker-4abil';
    static expectedVersion = '2024-05-29';

    get isTall() {
        return true;
    }
}
