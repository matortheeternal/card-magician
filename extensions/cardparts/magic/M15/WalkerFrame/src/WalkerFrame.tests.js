const TRANSFORM_FRONT = { isFrontDFC: () => true, isTransform: () => true };
const BACK = { isBackDFC: () => true, isTransform: () => true };

function assetPaths(frame) {
    const urls = [
        frame.frameFolder, frame.frameMaskUrl, frame.frameBlendMaskFolder,
        ...frame.borderCutMasks
    ];
    return urls.map(url => decodeURIComponent(url).split('/assets/')[1]);
}

describe('WalkerFrame', () => {
    let WalkerFrame;

    beforeEach(async () => {
        ({ default: WalkerFrame } = await import('./WalkerFrame.js'));
    });

    it('gives transforming fronts a frame with a point on the right', () => {
        expect(assetPaths(new WalkerFrame(TRANSFORM_FRONT, {}))).toEqual([
            'frame/notched/normal',
            'mask/frame mask/normal/notched.webp',
            'mask/frame blend mask/notched/normal',
            'mask/border cut/notched.webp'
        ]);
    });

    it('keeps the straight frame on tall cards and backs', () => {
        expect(assetPaths(new WalkerFrame({ isTall: () => true }, {}))).toEqual([
            'frame/tall', 'mask/frame mask/tall/base.webp', 'mask/frame blend mask/tall'
        ]);
        expect(assetPaths(new WalkerFrame(BACK, {}))).toEqual([
            'frame/back/normal',
            'mask/frame mask/normal/base.webp',
            'mask/frame blend mask/normal'
        ]);
    });
});
