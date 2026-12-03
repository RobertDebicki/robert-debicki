import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { rozwiazZadanie } from '../../src/lib/zeton';

describe('rozwiazZadanie', () => {
  it('zwraca liczbę, której skrót zaczyna się od zadanej liczby zerowych bitów', async () => {
    const n = await rozwiazZadanie('abc.def', 10);
    expect(createHash('sha256').update(`abc.def:${n}`).digest().readUInt32BE(0) >>> 22).toBe(0);
  });
});
