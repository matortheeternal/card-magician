import { getGames } from '../../../domain/game/gameManager.js';
import platform from '../../../shared/platformAdapter.js';

const L = localize('game-select');

export default class GameSelect extends ReactiveComponent {
    connectedCallback() {
        this.render();
        this.bind();
    }

    bind() {
        this.handleEvents('click', {
            install: () => this.emit('cm-game-select-install')
        });
        this.on('change', () => this.emit('cm-game-select-change', {
            gameId: this.selectedGameId
        }));
    }

    get games() {
        return this._games ||= getGames();
    }

    get select() {
        return this.querySelector('ltc-select');
    }

    get selectedGameId() {
        return this.select.value || null;
    }

    get placeholder() {
        return this.games.length ? '' : L`No games installed.`;
    }

    renderGame(game) {
        return (
            `<ltc-option value="${game.id}">
                ${L([game.name])}
                <small data-slot="suffix" class="text-muted">${game.version}</small>
            </ltc-option>`
        );
    }

    renderInstallButton() {
        if (!platform.canInstallLocalPackages) return '';
        return (
            `<ltc-button data-click-action="install">
                <ltc-icon data-slot="prefix" name="box-arrow-up"></ltc-icon>
                ${L`Install game package`}
            </ltc-button>`
        );
    }

    render() {
        this.innerHTML = (
            `<ltc-select label="${L`Game`}" placeholder="${this.placeholder}"
                value="${this.games[0]?.id ?? ''}">
                ${this.games.map(game => this.renderGame(game)).join('')}
            </ltc-select>
            ${this.renderInstallButton()}`
        );
    }
}

customElements.define('cm-game-select', GameSelect);
