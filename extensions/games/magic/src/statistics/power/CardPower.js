import { isCreature, isVehicle } from '../../domain/cardTraits/cardTypes.js';
import CreaturePoints from './creaturePoints/CreaturePoints.js';
import { describeFactors } from './estimateFactors.js';

function isScoredBody(face) {
    return isCreature(face) || isVehicle(face);
}

function creatureFaceIndex({ layout }) {
    const scored = layout.scoredFaces;
    return layout.faces.findIndex(face => scored.includes(face) && isScoredBody(face));
}

function finiteValue(estimate) {
    const value = estimate?.value;
    return Number.isFinite(value) ? value : null;
}

export default class CardPower {
    constructor(card, game, project) {
        this.card = card;
        this.game = game;
        this.project = project;
    }

    get estimate() {
        if (this.cachedEstimate !== undefined) return this.cachedEstimate;
        const { oracleAssistance } = this.game;
        this.cachedEstimate = oracleAssistance.cardEstimate(this.card, this.project);
        return this.cachedEstimate;
    }

    get parsed() {
        return this.estimate?.parsed ?? null;
    }

    get winRate() {
        return finiteValue(this.parsed?.winRate);
    }

    get speed() {
        return finiteValue(this.parsed?.speed);
    }

    get winRateFactors() {
        return describeFactors(this.parsed?.winRate?.factors ?? []);
    }

    get canonFlags() {
        return this.parsed?.canonFit?.flags ?? [];
    }

    get isFullyRecognized() {
        return this.parsed?.faces.every(face => face.isFullyRecognized) ?? false;
    }

    get creaturePoints() {
        if (this.cachedPoints !== undefined) return this.cachedPoints;
        const index = this.estimate ? creatureFaceIndex(this.estimate) : -1;
        const face = this.parsed?.faces[index];
        const isScored = face && CreaturePoints.scores(face);
        this.cachedPoints = isScored ? new CreaturePoints(face) : null;
        return this.cachedPoints;
    }
}
