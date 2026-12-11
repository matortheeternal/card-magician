import SagaFrameModule from '../SagaFrame/main.js';
import ClassFrame from './src/ClassFrame.js';

export default class ClassFrameModule extends SagaFrameModule {
    async init(card) {
        await super.init(card);
        card.frames = [ClassFrame];
    }
}
