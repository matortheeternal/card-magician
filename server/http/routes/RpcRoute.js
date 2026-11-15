import Route from './Route.js';
import { requireClientId } from '../clientId.js';
import OperationContext from '../../rpc/OperationContext.js';
import { dispatch } from '../../rpc/dispatch.js';

const MAX_REQUEST_SIZE = 128 * 1024 * 1024;

export default class RpcRoute extends Route {
    static requiresTrustedOrigin = true;

    static match(context) {
        return context.method === 'POST' && context.pathname === '/api/rpc';
    }

    get clientId() {
        return requireClientId(this.context.header('x-card-magician-client'));
    }

    async handle() {
        const clientId = this.clientId;
        const { operation, args } = await this.context.readJson(MAX_REQUEST_SIZE);
        const operationContext = new OperationContext(
            this.app, this.context.device, clientId
        );
        try {
            const value = await dispatch(operationContext, operation, args);
            this.context.sendJson(200, { value, error: null });
        } catch (error) {
            this.app.log.operationFailed(this.context.device, operation, error);
            this.context.sendJson(200, {
                error: { message: error.message, code: error.code }
            });
        }
    }
}
