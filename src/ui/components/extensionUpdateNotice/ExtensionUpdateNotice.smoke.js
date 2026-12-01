import './ExtensionUpdateNotice.js';

describe('Extension update notice', () => {
    let notice;

    beforeEach(async () => {
        notice = document.createElement('cm-extension-update-notice');
        notice.count = 2;
        document.body.appendChild(notice);
        await notice.alert.updateComplete;
    });

    afterEach(() => notice.remove());

    function dismissed() {
        return new Promise(resolve => {
            notice.addEventListener('extension-update-notice-dismissed', resolve,
                                    { once: true });
        });
    }

    it('announces the number of available updates', () => {
        expect(notice.textContent).toContain('2 extension updates are available.');
    });

    it('requests a review and then dismisses itself', async () => {
        const review = jasmine.createSpy('review');
        notice.addEventListener('extension-updates-review-requested', review);
        const closed = dismissed();
        notice.querySelector('[data-click-action="review"]').click();
        await closed;
        expect(review).toHaveBeenCalled();
        expect(notice.isConnected).toBeFalse();
    });

    it('dismisses without a review when postponed', async () => {
        const review = jasmine.createSpy('review');
        notice.addEventListener('extension-updates-review-requested', review);
        const closed = dismissed();
        notice.querySelector('[data-click-action="later"]').click();
        await closed;
        expect(review).not.toHaveBeenCalled();
    });
});
