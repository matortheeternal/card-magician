import ReactiveComponent from '../ReactiveComponent.js';
import {
    getFamilyDefaults, getPreferredTemplateDefault, getTemplateFamily
} from '../../../domain/template/templateRegistry.js';
import { refreshAutoTemplate } from '../../../domain/projects/projectManager.js';
import { flushPendingCardSaves } from '../../systems/cardEditingSystem.js';
import { escapeHTML } from '../../../shared/htmlUtils.js';

const L = localize('card-defaults');
const report = createReporter({ unit: 'PreferredTemplateFamily' });

function familyOptions() {
    const families = new Set(
        getFamilyDefaults(window.activeGame?.id).map(getTemplateFamily)
    );
    return [...families].map(id => ({ id, name: escapeHTML(id) }));
}

export default class PreferredTemplateFamily extends ReactiveComponent {
    static get fields() {
        return [{
            id: 'preferredTemplateFamily',
            type: 'select',
            label: L`Preferred template family`,
            options: familyOptions()
        }];
    }

    get fields() {
        return this.constructor.fields;
    }

    connectedCallback() {
        this.project = window.activeProject;
        this.model = {
            preferredTemplateFamily: getTemplateFamily(getPreferredTemplateDefault())
        };
        if (!this.fields[0].options.length) return;
        this.setAttribute('data-form-provider', '');
        this.render();
        this.bind();
    }

    bind() {
        this.on('cm-field-changed', event => {
            const family = event.detail.newValue;
            this.project.preferredTemplateFamily = family;
            this.emit('project-changed');
            this.refreshEditor(family).catch(error => report('refreshEditor', error));
        });
    }

    get cardForm() {
        return document.querySelector('cm-card-form');
    }

    async refreshEditor(family) {
        await flushPendingCardSaves();
        const isCurrent = () => window.activeProject === this.project
            && this.project.preferredTemplateFamily === family
            && !this.cardForm?.save.pending;
        const card = window.selectedProjectCard;
        if (card && isCurrent()) await refreshAutoTemplate(card, isCurrent);
    }

    render() {
        return this.innerHTML = (
            `<form-field field-id="preferredTemplateFamily"></form-field>`
        );
    }
}

customElements.define('cm-preferred-template-family', PreferredTemplateFamily);
