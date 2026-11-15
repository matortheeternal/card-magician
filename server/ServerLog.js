export default class ServerLog {
    write(level, message, details) {
        const line = `${new Date().toISOString()} [${level}] ${message}`;
        const output = level === 'error' ? console.error : console.log;
        if (details === undefined) return output(line);
        output(line, details);
    }

    info(message, details) {
        this.write('info', message, details);
    }

    error(message, error) {
        this.write('error', message, error?.stack ?? error);
    }

    audit(event, details) {
        this.write('audit', event, JSON.stringify(details));
    }

    operationFailed(device, operation, error) {
        if (error.code !== 'ACCESS_DENIED') return;
        const { message } = error;
        this.audit('access-denied', { device: device.id, operation, message });
    }
}
