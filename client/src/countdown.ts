//whole seconds until the deadline
export function secondsLeft (deadline: number, now: number): number {
    return Math.max(0, Math.ceil((deadline - now) / 1000));
}