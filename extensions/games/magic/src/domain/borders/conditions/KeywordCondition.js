import BorderCondition from './BorderCondition.js';

const L = localize('game-magic');

export default class KeywordCondition extends BorderCondition {
    static kind = 'keyword';
    static label = L`Has keyword`;

    matches(face) {
        return activeGame.oracleAssistance.faceKeywords(face).includes(this.value);
    }
}
