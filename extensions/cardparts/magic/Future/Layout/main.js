const MATRIX_METRICS = {
    ascentOverride: '80%',
    descentOverride: '0%',
    lineGapOverride: '0%'
};

export default class FutureLayoutModule extends CardMagicianModule {
    async init() {
        await this.loadFont('Matrix', 'matrix-bold.ttf', MATRIX_METRICS);
        await this.loadFont('ModMatrix', 'modmatrix.ttf', MATRIX_METRICS);
    }
}
