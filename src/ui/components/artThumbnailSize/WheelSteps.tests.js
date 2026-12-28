import WheelSteps from './WheelSteps.js';

describe('Wheel steps', () => {
    it('takes one step for each notch of a mouse wheel', () => {
        const steps = new WheelSteps();
        expect([-120, -120, 120].map(delta => steps.add(delta))).toEqual([1, 1, -1]);
    });

    it('gathers small touchpad movements into one step', () => {
        const steps = new WheelSteps();
        expect([-15, -15, -15, -15].map(delta => steps.add(delta))).toEqual([0, 0, 1, 0]);
    });

    it('starts over when the direction changes', () => {
        const steps = new WheelSteps();
        expect([-30, 30, 30].map(delta => steps.add(delta))).toEqual([0, 0, -1]);
    });
});
