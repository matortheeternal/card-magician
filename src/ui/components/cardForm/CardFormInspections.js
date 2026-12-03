import presentInspections, { describeFindings } from './cardInspectionPresentation.js';

const SMOKE_TESTING = appEnvironment.args.includes('--run-smoke-tests');
const INSPECTION_DELAY = SMOKE_TESTING ? 30 : 250;
const FACE_IDS = ['front', 'back'];

const report = createReporter({
    unit: 'CardFormInspections',
    label: 'Card Editor'
});

export default class CardFormInspections {
    #timer;

    constructor(form) {
        this.form = form;
    }

    get summary() {
        return this.form.querySelector('.inspection-summary');
    }

    get fields() {
        return this.form.querySelectorAll('form-field');
    }

    bind() {
        this.stop();
        const card = this.form.editorCard;
        const game = window.activeGame;
        if (!card || !game?.cardInspector) return;
        const schedule = () => this.schedule();
        const { config, oracleAssistance, cardInspector } = game;
        const projectFields = [
            ...oracleAssistance.definitionFields, 'inspectionOverrides', 'illustrator'
        ];
        this.form.watch('inspection-config', config,
                        cardInspector.editorDisplayConfigKey, schedule);
        this.form.watch('inspection-project', window.activeProject, projectFields,
                        schedule);
        for (const faceId of FACE_IDS)
            this.form.watch(`inspection-${faceId}`, card[faceId], null, schedule);
        schedule();
    }

    schedule() {
        this.stop();
        this.#timer = setTimeout(() => this.refresh(), INSPECTION_DELAY);
    }

    stop() {
        clearTimeout(this.#timer);
    }

    refresh() {
        this.stop();
        const game = window.activeGame;
        const project = window.activeProject;
        const card = this.form.editorCard;
        if (!game?.cardInspector || !project || !card || !this.form.isConnected) return;
        try {
            return this.present(game, project, card);
        } catch (error) {
            report('inspect', error, [card]);
        }
    }

    present(game, project, card) {
        const { cardInspector, config } = game;
        const findings = cardInspector.inspect(card, project);
        const described = describeFindings(findings, game.inspections);
        const visible = cardInspector.editorFindings(described, project, config);
        this.form.inspectionPopup.close();
        presentInspections(visible, this.fields, this.summary);
        this.form.emit('card-inspections-updated', {
            project, card: card.baseCard, findings: described
        });
        return described;
    }
}
