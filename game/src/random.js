// Ember Clash — seeded randomness.
// One clear job: deterministic dice for the demo/attract mode, so a
// screenshot run can be replayed exactly. Real matches use Math.random.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A tiny shuffle-bag: draws without repeating until the bag is empty.
export function makeBag(rand, items) {
  let bag = [];
  return function draw() {
    if (bag.length === 0) bag = [...items];
    const i = Math.floor(rand() * bag.length);
    return bag.splice(i, 1)[0];
  };
}
