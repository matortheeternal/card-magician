export default class Route {
    static requiresDevice = true;
    static requiresTrustedOrigin = false;

    static match(context) {
        return null;
    }

    constructor(context, match) {
        Object.assign(this, { context, match, app: context.app });
    }

    handle() {
        throw new Error('handle must be implemented');
    }
}
