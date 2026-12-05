export default class BorderCondition {
    static kind = '';
    static label = '';

    static fromData({ value }) {
        return new this(value ?? '');
    }

    constructor(value) {
        this.value = value.trim().toLowerCase();
    }

    matches(face) {
        throw new Error('Not implemented');
    }
}
