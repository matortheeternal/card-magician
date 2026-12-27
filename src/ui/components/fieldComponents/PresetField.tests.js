import './PresetField.js';

const FIELD = {
    id: 'scale',
    label: 'Resolution',
    type: 'preset',
    options: [{ id: '1', name: 'Small' }, { id: '2', name: 'Large' }]
};

describe('PresetField', () => {
    let element;

    function createField(model) {
        element = document.createElement('cm-preset-field');
        element.setModelAndField(model, FIELD);
        document.body.append(element);
        return element;
    }

    function choose(value) {
        element.select.value = value;
        element.select.dispatchEvent(new Event('change', { bubbles: true }));
    }

    function type(value) {
        element.customInput.value = value;
        element.customInput.dispatchEvent(new Event('input', { bubbles: true }));
    }

    afterEach(() => element?.remove());

    it('selects the preset matching the value and hides the custom input', () => {
        createField({ scale: '2' });
        expect(element.select.value).toBe('2');
        expect(element.customInput.hidden).toBeTrue();
    });

    it('shows a value no preset matches as custom', () => {
        createField({ scale: '2.5' });
        expect(element.select.value).toBe('custom');
        expect(element.customInput.hidden).toBeFalse();
        expect(element.customInput.value).toBe('2.5');
    });

    it('keeps the value when custom is chosen, then saves what is typed', () => {
        const model = { scale: '2' };
        createField(model);
        choose('custom');
        expect(element.customInput.hidden).toBeFalse();
        expect(model.scale).toBe('2');
        type('1.5');
        expect(model.scale).toBe('1.5');
    });

    it('stays on custom when a typed value matches a preset', () => {
        const model = { scale: '1.5' };
        createField(model);
        type('1');
        expect(model.scale).toBe('1');
        expect(element.select.value).toBe('custom');
    });

    it('saves a chosen preset and hides the custom input', () => {
        const model = { scale: '1.5' };
        createField(model);
        choose('2');
        expect(model.scale).toBe('2');
        expect(element.customInput.hidden).toBeTrue();
    });
});
