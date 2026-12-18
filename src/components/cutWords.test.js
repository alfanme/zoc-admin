import { expect, test } from 'vitest';
import { cutWords } from './cutWords';

test.each([
    [23, 'Jl. Merdeka No. 12...'],
    [20, 'Jl. Merdeka No...'],
    [3, 'Jl...'],
])('an address with room for %i letters is cut to "%s"', (room, expected) => {
    expect(cutWords('Jl. Merdeka No. 12, (Bukit Kecil)', text => text.length <= room)).toBe(expected);
});
