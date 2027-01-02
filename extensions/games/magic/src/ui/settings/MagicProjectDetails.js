import setInfoFields from './setInfoFields.js';
import '../editSetSymbol/EditSetSymbol.js';

const L = localize('game-magic');

export default class MagicProjectDetails extends CardMagicianSettings {
    static id = 'cm-magic-project-details';
    static parentId = 'cm-project-settings';
    static label = L`Details`;
    static groupWeight = 200;

    static search(query) {
        const familyFields = customElements.get('cm-preferred-template-family')?.fields;
        return [...setInfoFields, ...(familyFields ?? [])].filter(field => {
            return this.fieldMatches(field, query);
        });
    }

    bind() {
        this.addEventListener('cm-field-changed', event => {
            if (event.target.closest('cm-preferred-template-family')) return;
            this.emit('project-changed');
        });
    }

    get model() {
        return window.activeProject;
    }

    get fields() {
        return setInfoFields;
    }

    render() {
        this.innerHTML = (
            `<form-field field-id="title"></form-field>
            <form-field field-id="description"></form-field>
            <div class="field-group">
                <cm-preferred-template-family></cm-preferred-template-family>
                <form-field field-id="defaultBorderColor"></form-field>
                <form-field field-id="illustrator"></form-field>
                <form-field field-id="designer"></form-field>
                <form-field field-id="legalText"></form-field>
                <form-field field-id="footnote"></form-field>
                <form-field field-id="setCode"></form-field>
                <form-field field-id="language"></form-field>
                <form-field field-id="collectorNumberFormat"></form-field>
                <form-field field-id="rarityOrder"></form-field>
                <form-field field-id="defaultStamp"></form-field>
                <form-field field-id="stampBehavior"></form-field>
                <form-field field-id="commonReminderPolicy"></form-field>
                <form-field field-id="rareReminderPolicy"></form-field>
                <form-field field-id="cardTextColor"></form-field>
                <form-field field-id="targetMinFontSize"></form-field>
            </div>
            <form-field field-id="backImage"></form-field>
            <cm-edit-set-symbol></cm-edit-set-symbol>`
        );
    }
}
