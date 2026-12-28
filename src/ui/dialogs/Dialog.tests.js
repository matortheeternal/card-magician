import ChoiceDialog from './ChoiceDialog.js';

describe('Dialog', () => {
    it('resolves when dismissed before show() settles', async () => {
        const dialog = new ChoiceDialog('Pick one', {
            title: 'Test',
            choices: [{ label: 'First', value: 'first' }]
        });
        const render = dialog.render.bind(dialog);
        dialog.render = () => {
            render();
            dialog.element.show = () => new Promise(() => {});
            dialog.element.hide = () => {
                dialog.element.dispatchEvent(new Event('ltc-after-hide'));
            };
        };

        const shown = dialog.show();
        const buttons = dialog.element.querySelectorAll('ltc-button');
        const choice = [...buttons].find(button => button.textContent === 'First');
        choice.click();

        expect(await shown).toBe('first');
        expect(dialog.element.isConnected).toBeFalse();
    });
});
