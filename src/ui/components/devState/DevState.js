import ReactiveComponent from '../ReactiveComponent.js';
import { flushBeforeExit } from '../../../lifecycle.js';
import platform from '../../../shared/platformAdapter.js';
import { selectCard } from '../../../domain/projects/projectManager.js';
import { executeAction } from '../../systems/actionSystem.js';

export default class DevState extends ReactiveComponent {
    dirty = false;
    building = false;
    opened = null;

    connectedCallback() {
        this.render();
        this.bind();
    }

    bind() {
        this.handleEvents('click', {
            rebuild: () => this.onRebuildClick(),
            dismiss: () => this.onDismissClick()
        });
        this.ws = new WebSocket('ws://127.0.0.1:3344');
        this.opened = new Promise((resolve, reject) => {
            this.ws.addEventListener('open', resolve);
        });
        this.ws.addEventListener('message', event => this.onWebSocketMessage(event));
    }

    async requestData() {
        await this.opened;
        this.ws.send(JSON.stringify({'action': 'request data'}));
    }

    get primaryButton() {
        return this.querySelector('ltc-button:first-of-type');
    }

    get dismissButton() {
        return this.querySelector('ltc-button[data-click-action="dismiss"]');
    }

    get labelContainer() {
        return this.querySelector('.label');
    }

    get errorContainer() {
        return this.querySelector('.error');
    }

    updateError(error) {
        this.errorContainer?.remove();
        if (!error) return;

        const div = document.createElement('div');
        div.className = 'error';
        div.textContent = error;
        this.appendChild(div);
    }

    render() {
        if (!this.dirty) {
            this.hidden = true;
            return;
        }
        this.innerHTML ||= (
            `<div class="label">Local changes detected</div>
            <ltc-button color="primary" data-click-action="rebuild">
                Rebuild
            </ltc-button>
            <ltc-button color="danger" data-click-action="dismiss">
                Dismiss
            </ltc-button>`
        );
        this.hidden = false;
    }

    async rebuild() {
        const cardIndex = window.selectedProjectCard
            ? activeProject.cards.indexOf(window.selectedProjectCard)
            : -1;
        const msg = {
            action: 'rebuild',
            gameId: window.activeGame?.id,
            project: window.activeProject?.filePath,
            card: cardIndex
        };
        this.ws.send(JSON.stringify(msg));
    }

    startBuild() {
        this.updateError(null);
        this.labelContainer.textContent = 'Rebuilding...';
        this.primaryButton.loading = true;
        this.primaryButton.disabled = true;
        this.dismissButton.hidden = true;
    }

    handleRebuildError(error) {
        log('state').error(error);
        this.labelContainer.textContent = 'Build error';
        this.updateError('Build failed. See terminal.');
        this.primaryButton.loading = false;
        this.primaryButton.disabled = false;
        this.primaryButton.color = 'success';
        this.dismissButton.hidden = false;
        const body = this.primaryButton
            .querySelector(':scope > button > [data-slot="body"]')
            ?? this.primaryButton;
        body.textContent = 'Retry';
    }

    async onWebSocketMessage(event) {
        const msg = JSON.parse(event.data);
        log('state').debug('received message', msg);
        this.dirty = msg.dirty;
        if (this.dirty) this.render();
        if (msg.lastError) this.handleRebuildError(msg.lastError);
        if (msg.reload) {
            await flushBeforeExit();
            platform.reloadApp();
        }
        if (!msg.openProject) return;
        executeAction('start-project', msg.openProject);
        document.addEventListener('cm-loaded', () => {
            if (Number.isInteger(msg.selectCard))
                void selectCard(activeProject.cards[msg.selectCard]);
        }, { once: true });
    }

    async onRebuildClick() {
        if (this.building) return;
        this.startBuild();
        try {
            await this.rebuild();
        } catch (error) {
            this.handleRebuildError(error);
        }
    }

    async onDismissClick() {
        this.hidden = true;
    }
}

customElements.define('dev-state', DevState);
