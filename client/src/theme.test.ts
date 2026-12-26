import { describe, expect, it } from "vitest";
import css from './index.css?raw';

//finds a color in css
function colour(name: string): string {
    const found = css.match(new RegExp(`--${name}: (#[0-9a-f]{6});`));
    if (!found) throw new Error (`--${name} is missing from index.css`);
    return found[1]!;
}

//how bright a colour looks to the eye, 0(b) to 1(w)
function brightness(hex: string): number {
    const [red, green, blue] = [1, 3, 5]. map ((start) => {
        const part = parseInt(hex.slice(start, start + 2), 16) /255;
        return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4
    });
    return 0.2126 * red! + 0.7152 * green! + 0.0722 * blue!;
}

//1 means the 2 colours are the same thus 21 is b/w
function contrast(a: string, b: string): number {
    const [dark, light] = [brightness(colour(a)), brightness(colour(b))].sort((x, y) => x - y);
    return (light! + 0.05) / (dark! + 0.05);
}

describe ('theme colours', () => {
    it.each ([
        ['text', 'page'],
        ['text', 'panel'],
        ['page', 'cyan'],
        ['page', 'yellow'],
        ['page', 'green'],
        ['page', 'red'],
    ])('%s is easy to read on %s', (text, background) => {
        expect (contrast(text, background)).toBeGreaterThanOrEqual(4.5);
    });

    it('shows button borders clearly against the page', () => {
        expect(contrast('line', 'page')).toBeGreaterThanOrEqual(3);
    });
});