import Modal from '../Modal.js';
import { registerModal } from '../modalManager.js';
import { escapeHTML } from '../../../shared/htmlUtils.js';
import licenseText from '../../../../LICENSE' with { type: 'text' };
import { thirdPartyLicense, thirdPartyPackages } from './licenseTexts.js';

const L = localize('license-modal');

function renderCopyright(line) {
    return `<small class="text-muted">${escapeHTML(line)}</small>`;
}

function renderPackage({ name, version, copyrights }, index) {
    return (
        `<li data-index="${index}">
            <div>
                <strong>${escapeHTML(name)}</strong>
                <small class="text-muted">${escapeHTML(version ?? '')}</small>
                ${copyrights.map(renderCopyright).join('')}
            </div>
            <ltc-button size="small" data-click-action="toggleLicense">
                <ltc-icon data-slot="prefix" name="file-text"></ltc-icon>
                ${L`License`}
            </ltc-button>
            <pre hidden></pre>
        </li>`
    );
}

export default class LicenseModal extends Modal {
    static id = 'cm-license-modal';
    title = L`Licenses`;

    renderBody() {
        return (
            `<div ltc-scope>
                <ltc-tabs publish="license-tabs">
                    <ltc-tab value="card-magician" active>Card Magician</ltc-tab>
                    <ltc-tab value="third-party">${L`Third-party software`}</ltc-tab>
                </ltc-tabs>
                <ltc-router subscribe="license-tabs">
                    <ltc-view value="card-magician" active>
                        <pre>${escapeHTML(licenseText)}</pre>
                    </ltc-view>
                    <ltc-view value="third-party">
                        <p class="text-muted">${escapeHTML(L`Card Magician includes the
                            following open source software.`)}</p>
                        <ul>${thirdPartyPackages.map(renderPackage).join('')}</ul>
                    </ltc-view>
                </ltc-router>
            </div>`
        );
    }

    get onClickHandlers() {
        return {
            ...super.onClickHandlers,
            toggleLicense: event => this.toggleLicense(event.target.closest('li'))
        };
    }

    async toggleLicense(item) {
        const text = item.querySelector('pre');
        text.textContent ||= await thirdPartyLicense(Number(item.dataset.index));
        text.hidden = !text.hidden;
    }

    renderActions() {
        return `<ltc-button data-click-action="close">${L`Close`}</ltc-button>`;
    }
}

registerModal(LicenseModal);
