import BleedStrategy from './BleedStrategy.js';

const L = localize('card-images-exporter');

export default class BlackBleed extends BleedStrategy {
    static id = 'black';

    static get label() {
        return L`Solid black`;
    }

    paintBleed(ctx) {
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    }
}
