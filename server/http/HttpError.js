const statusByCode = {
    ENOENT: 404,
    ENOTDIR: 404,
    EISDIR: 404,
    ACCESS_DENIED: 403
};

export default class HttpError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }

    static statusOf(error) {
        return error.status ?? statusByCode[error.code] ?? 500;
    }
}
