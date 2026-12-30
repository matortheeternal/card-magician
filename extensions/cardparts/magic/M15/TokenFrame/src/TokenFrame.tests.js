function pathOf(url) {
    return decodeURIComponent(url).split('/TokenFrame/assets/')[1];
}

describe('M15 token frame', () => {
    let previousGame;
    let TokenFrame;
    let ClearTokenFrame;

    beforeEach(async () => {
        previousGame = window.activeGame;
        window.activeGame = { ManaScribe: { ManaCost: {} } };
        TokenFrame = (await import('./TokenFrame.js')).default;
        ClearTokenFrame = (await import('./ClearTokenFrame.js')).default;
    });

    afterEach(() => {
        window.activeGame = previousGame;
    });

    const frameOf = card => new TokenFrame(card, {});

    it('uses the clear frame only when it is chosen', () => {
        expect(ClearTokenFrame.matches({ frame: 'clear' })).toBe(true);
        expect(ClearTokenFrame.matches({ frame: 'standard' })).toBe(false);
        expect(ClearTokenFrame.matches({ frame: 'normal' })).toBe(false);
        expect(ClearTokenFrame.matches({})).toBe(false);
    });

    it('picks the artwork by the height of the text box', () => {
        const short = frameOf({ hasNoText: () => true, isTall: () => true });
        const tall = frameOf({ hasNoText: () => false, isTall: () => true });
        const normal = frameOf({ hasNoText: () => false, isTall: () => false });
        expect(pathOf(short.frameFolder)).toBe('frame/short');
        expect(pathOf(tall.frameFolder)).toBe('frame/tall');
        expect(pathOf(normal.frameFolder)).toBe('frame/normal');
        expect(pathOf(tall.trimMaskUrl)).toBe('mask/trim/tall.webp');
    });

    it('never puts stars on the clear frame', () => {
        const frame = new ClearTokenFrame({ nyxStyle: 'standard' }, {});
        expect(frame.showNyxTrim).toBe(false);
    });
});
