import regexAtModuleScope from './regex-at-module-scope.js';
import jsdocSyntax from './jsdoc-syntax.js';
import complexity from './complexity.js';
import iconNames from './icon-names.js';

export default {
    rules: {
        'regex-at-module-scope': regexAtModuleScope,
        'jsdoc-syntax': jsdocSyntax,
        complexity,
        'icon-names': iconNames
    }
};
