// Array shuffling and balanced 8-to-10-item set splitting for Matching mode.

export function shuffleArray<T>(arr: readonly T[]): T[] {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = temp;
  }
  return copy;
}

export function splitIntoSets<T>(items: readonly T[]): T[][] {
  const n = items.length;
  if (n === 0) return [];
  if (n <= 10) return [items.slice()];

  const numSets = Math.ceil(n / 10);
  const base = Math.floor(n / numSets);
  const rem = n % numSets;
  const sets: T[][] = [];
  let idx = 0;

  for (let s = 0; s < numSets; s++) {
    const size = base + (s < rem ? 1 : 0);
    sets.push(items.slice(idx, idx + size));
    idx += size;
  }

  return sets;
}
