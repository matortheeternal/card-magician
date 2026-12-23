import { replaceTrailingToken, trailingToken } from './trailingToken.js';

describe('Art search trailing token', () => {
    it('finds the word being typed without its prefix', () => {
        expect(trailingToken('green elf').value).toBe('elf');
        expect(trailingToken('red -t:drag').value).toBe('drag');
        expect(trailingToken('elf ').value).toBe('');
    });

    it('replaces only the word being typed and keeps its negation', () => {
        expect(replaceTrailingToken('green el', 't:elf')).toBe('green t:elf ');
        expect(replaceTrailingToken('red -t:drag', 't:dragon')).toBe('red -t:dragon ');
    });
});
