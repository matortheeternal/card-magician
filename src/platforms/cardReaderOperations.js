export function createCardReaderOperations(call) {
    return {
        mtgrrVersion(executable) {
            return call('mtgrrVersion', executable);
        },
        mtgrrDownloadModels(executable) {
            return call('mtgrrDownloadModels', executable);
        },
        cardReaderStart(executable, imagePaths, options) {
            return call('cardReaderStart', executable, imagePaths, options);
        },
        cardReaderNext() {
            return call('cardReaderNext');
        },
        cardReaderClose() {
            return call('cardReaderClose');
        }
    };
}
