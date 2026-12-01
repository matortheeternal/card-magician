import './installPackageModal.js';
import { CardPartExtension, GameExtension }
    from '../../../domain/extensions/extensionClasses.js';

describe('Extension change modals', () => {
    let modal;

    function packageExtension(Class, file, id, installedVersion, compatibility) {
        const metadata = { id, version: '1.0.0', compatibility };
        const extension = new Class(`package/${file}`, metadata);
        extension.installedVersion = installedVersion;
        return extension;
    }

    beforeEach(() => {
        modal = document.createElement('cm-install-package-modal');
        modal.data = { extensions: [
            packageExtension(GameExtension, 'game.json', 'magic', null),
            packageExtension(
                CardPartExtension, 'Frame/module.json', 'magic/Frame', '0.5'
            ),
            packageExtension(CardPartExtension, 'Text/module.json', 'magic/Text', '1.0'),
            packageExtension(CardPartExtension, 'Art/module.json', 'magic/Art', null, {
                cardMagician: '>=999.0.0'
            })
        ] };
        document.body.appendChild(modal);
    });

    afterEach(() => modal.remove());

    function rowBadges() {
        return [...modal.querySelectorAll('article')].map(row => [
            row.querySelector('strong').textContent,
            row.querySelector('sl-badge').textContent
        ]);
    }

    it('groups package extensions and selects the installable ones', () => {
        expect(rowBadges()).toEqual([
            ['magic', 'New'], ['magic/Art', 'Incompatible'],
            ['magic/Frame', 'Updated'], ['magic/Text', 'Installed']
        ]);
        expect(modal.selectedChanges.map(change => change.name))
            .toEqual(['magic', 'magic/Frame']);
        expect(modal.applyButton.textContent).toBe('Install selected (2)');
        expect(modal.summary.textContent).toContain('Selected to install: 2');
        expect(modal.summary.textContent).toContain('Incompatible: 1');
        const art = modal.querySelector('[data-change-index="3"]');
        expect(art.disabled).toBeTrue();
        expect(art.closest('article').title)
            .toContain('Requires Card Magician >=999.0.0');
    });

    it('updates the install button when a row is deselected', () => {
        const checkbox = modal.querySelector('sl-checkbox[data-change-index="0"]');
        checkbox.checked = false;
        checkbox.dispatchEvent(new CustomEvent('sl-change', { bubbles: true }));
        expect(modal.applyButton.textContent).toBe('Install selected (1)');
        expect(modal.applyButton.disabled).toBeFalse();
    });

    it('hides unavailable extensions on request', () => {
        modal.availabilityFilter.checked = true;
        modal.availabilityFilter.dispatchEvent(
            new CustomEvent('sl-change', { bubbles: true })
        );
        expect(modal.changeList.hasAttribute('data-hide-unavailable')).toBeTrue();
        const text = modal.querySelector('[data-change-index="2"]').closest('article');
        expect(getComputedStyle(text).display).toBe('none');
    });
});
