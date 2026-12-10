import { isChoiceField } from './cardOptionValues.js';

function choiceValues(model) {
    const values = {};
    for (const field of model.fields.concat(model.options)) {
        if (!isChoiceField(field)) continue;
        values[field.id] = structuredClone(model[field.id]);
    }
    return values;
}

export default class FaceChoiceSnapshot {
    constructor(face) {
        this.values = choiceValues(face);
        this.subcards = new Map(
            face.subcards.map(subcard => [subcard.id, choiceValues(subcard)])
        );
    }

    restoreInto(faceData) {
        const restored = { ...faceData, ...structuredClone(this.values) };
        for (const [id, values] of this.subcards)
            restored[id] = { ...faceData[id], ...structuredClone(values) };
        return restored;
    }
}
