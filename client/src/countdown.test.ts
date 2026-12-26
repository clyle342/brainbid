import { describe, expect, it } from "vitest";
import {secondsLeft} from './countdown'

describe('secondsLeft', () => {
    it('shows the full time at the start', () => {
        expect (secondsLeft(15_000, 0)).toBe(15);
    })
});

it('round up, so the player never sees 0 while there is still time', () => {
    expect(secondsLeft(15_000, 14_000)).toBe(1);
});

it('is 0 when the time is up', () => {
    expect(secondsLeft(15_000, 15_000)).toBe(0);
});

it('never goes below 0', () => {
    expect (secondsLeft(15_000, 99_000)).toBe(0);
});