//small tools shared by tests
export const seededRandom = (seed: number) => {
    let state = seed;
    return () => {
        state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
    };
};

//a clock that only moves when a test tells it to so no test has to wait
export const makeClock = (startMs = 1_000_000) => {
    let time = startMs;
    return {
        now: () => time,
        advance: (ms: number) => {
            time += ms;
        },
    };
};