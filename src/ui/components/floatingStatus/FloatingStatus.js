import { registerAction } from '../../systems/actionSystem.js';
import { esc, escapeHTML } from '../../../shared/htmlUtils.js';

const states = {
    changes: {
        icon: 'circle-half',
        message: 'Unsaved changes'
    },
    saving: {
        icon: 'spinner',
        message: 'Saving...'
    },
    saved: {
        icon: 'check-circle',
        message: 'Saved',
        complete: true
    },
    failed: {
        icon: 'exclamation-circle',
        message: 'Save failed'
    }
};

export default class FloatingStatus extends ReactiveComponent {
    connectedCallback() {
        this.render = this.render.debounce(100);
        this.render();
        this.bind();
    }

    bind() {
        registerAction('set-status', stateId => {
            this.state = states[stateId];
            this.hidden = false;
            this.render();
        });
    }

    render() {
        if (this.timeout) clearTimeout(this.timeout);
        if (!this.state) {
            this.hidden = true;
            return;
        }
        this.classList.remove('hidden');
        this.innerHTML = [
            (this.state.icon === 'spinner'
                ? `<ltc-icon library="core" name="spinner"></ltc-icon>`
                : `<ltc-icon name="${esc(this.state.icon)}"></ltc-icon>`),
            `<span>${escapeHTML(this.state.message)}</span>`
        ].join('\n');
        if (this.state.complete)
            this.timeout = setTimeout(() => this.classList.add('hidden'), 4000);
    }
}

customElements.define('cm-floating-status', FloatingStatus);
