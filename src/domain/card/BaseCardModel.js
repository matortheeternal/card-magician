import { getModuleClass } from '../template/moduleRegistry.js';
import RenderScheduler from '../template/renderScheduler.js';
import { resolveContainerNames } from '../template/moduleContainers.js';
import { loadModuleStylesheets } from '../template/moduleStylesheets.js';
import { initializeFields, knownFieldValue } from '../../ui/systems/fieldSystem.js';
import { resolvedView } from './autoChoices.js';

const report = createReporter({ unit: 'BaseCardModel', label: 'Card' });

export default class BaseCardModel {
    fields = [];
    options = [];
    modules = [];

    constructor(key) {
        this.id = key;
    }

    dispose() {
        this.modules.forEach(module => module.dispose());
    }

    async saveField(field) {
        if (Object.hasOwn(field, 'save'))
            return field.save(this[field.id], this);
        return this[field.id];
    }

    async loadField(cardFaceData, field) {
        if (Object.hasOwn(field, 'load'))
            return field.load(cardFaceData);
        return cardFaceData[field.id];
    }

    async save() {
        const cardData = {};
        for (const field of this.fields.concat(this.options))
            cardData[field.id] = await this.saveField(field);
        return cardData;
    }

    async load(cardFaceData) {
        if (!cardFaceData) return;
        for (const field of this.fields.concat(this.options)) {
            if (!Object.hasOwn(cardFaceData, field.id)) continue;
            const value = await this.loadField(cardFaceData, field);
            this[field.id] = knownFieldValue(field, value);
        }
    }

    loadModule(modulePath) {
        try {
            const Module = getModuleClass(modulePath);
            if (!Module) throw new Error(`Module not found: ${modulePath}`);
            return new Module(this, modulePath);
        } catch (error) {
            report('loadModule', error, [modulePath]);
            log('plugin').error('Failed to load module:', error);
        }
    }

    loadModules(components) {
        const modules = components.map(component => this.loadModule(component));
        this.modules.push(...modules.filter(Boolean));
    }

    get resolved() {
        return resolvedView(this, this.fields.concat(this.options));
    }

    get renderRoot() {
        return this.dom.root;
    }

    get subcardKey() {
        return null;
    }

    setupRenderPipeline() {
        resolveContainerNames(this);
        this.modules.forEach(module => {
            module.requestRender = options => {
                RenderScheduler.requestRender(this, module, options);
            };
        });
    }

    loadFields(key = 'fields') {
        for (const module of this.modules) {
            const fields = module[key];
            initializeFields(fields, this);
            this[key].push(...fields);
        }
    }

    hasLoadedModule(module) {
        const modules = this.modules.concat(this.parent?.()?.modules || []);
        return modules.some(m => {
            return m.constructor === module.constructor
                && m !== module;
        });
    }

    async loadStyles(parent) {
        const modules = this.modules.filter(module => !parent?.hasLoadedModule(module));
        const stylesheets = await Promise.all(modules.map(loadModuleStylesheets));
        (parent?.dom || this.dom).addStylesheets(stylesheets.flat());
    }

    async initializeModules(template, parent) {
        await Promise.all(this.modules.map(module => {
            return module.init(this, template);
        }));
        this.loadFields();
        this.loadFields('options');
        await this.loadStyles(parent);
    }

    bindWatchers() {
        this.modules.forEach(module => {
            const watch = module.watch.bind(module);
            module.bind(this, watch);
        });
    }
}
