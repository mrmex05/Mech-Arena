export const RNG_ALGORITHM_VERSION = "xoshiro128ss-v1" as const;

const UINT32_RANGE = 0x1_0000_0000;
const UINT64_MASK = 0xffff_ffff_ffff_ffffn;
const SPLITMIX_INCREMENT = 0x9e37_79b9_7f4a_7c15n;

export type RngPurpose = string;

export interface RngSnapshot {
  readonly algorithm: typeof RNG_ALGORITHM_VERSION;
  readonly state: readonly [number, number, number, number];
  readonly drawCount: number;
}

function rotateLeft32(value: number, count: number): number {
  return ((value << count) | (value >>> (32 - count))) >>> 0;
}

function splitMix64Next(state: bigint): readonly [bigint, bigint] {
  const nextState = (state + SPLITMIX_INCREMENT) & UINT64_MASK;
  let value = nextState;
  value = ((value ^ (value >> 30n)) * 0xbf58_476d_1ce4_e5b9n) & UINT64_MASK;
  value = ((value ^ (value >> 27n)) * 0x94d0_49bb_1331_11ebn) & UINT64_MASK;
  value ^= value >> 31n;
  return [nextState, value & UINT64_MASK];
}

export function parseSeedHex64(seedHex64: string): bigint {
  if (!/^[0-9a-fA-F]{16}$/.test(seedHex64)) {
    throw new Error("Seed must contain exactly 16 hexadecimal characters");
  }
  return BigInt(`0x${seedHex64}`);
}

export function normalizeSeedHex64(seedHex64: string): string {
  return parseSeedHex64(seedHex64).toString(16).padStart(16, "0");
}

export function expandSeedHex64(
  seedHex64: string,
): readonly [number, number, number, number] {
  let state = parseSeedHex64(seedHex64);
  let first: bigint;
  let second: bigint;
  [state, first] = splitMix64Next(state);
  [state, second] = splitMix64Next(state);
  void state;

  const words: [number, number, number, number] = [
    Number(first & 0xffff_ffffn) >>> 0,
    Number((first >> 32n) & 0xffff_ffffn) >>> 0,
    Number(second & 0xffff_ffffn) >>> 0,
    Number((second >> 32n) & 0xffff_ffffn) >>> 0,
  ];
  if (words.every((word) => word === 0)) {
    words[0] = 1;
  }
  return words;
}

function validateState(
  state: readonly number[],
): asserts state is readonly [number, number, number, number] {
  if (
    state.length !== 4 ||
    state.some(
      (word) => !Number.isInteger(word) || word < 0 || word >= UINT32_RANGE,
    )
  ) {
    throw new Error("RNG state must contain four unsigned 32-bit integers");
  }
  if (state.every((word) => word === 0)) {
    throw new Error("The all-zero xoshiro state is invalid");
  }
}

export class DeterministicRng {
  readonly #state: [number, number, number, number];
  #drawCount: number;

  public constructor(seedHex64: string);
  public constructor(snapshot: RngSnapshot);
  public constructor(seedOrSnapshot: string | RngSnapshot) {
    if (typeof seedOrSnapshot === "string") {
      this.#state = [...expandSeedHex64(seedOrSnapshot)];
      this.#drawCount = 0;
      return;
    }
    if (seedOrSnapshot.algorithm !== RNG_ALGORITHM_VERSION) {
      throw new Error(`Unsupported RNG algorithm: ${seedOrSnapshot.algorithm}`);
    }
    validateState(seedOrSnapshot.state);
    if (!Number.isSafeInteger(seedOrSnapshot.drawCount) || seedOrSnapshot.drawCount < 0) {
      throw new Error("RNG draw count must be a non-negative safe integer");
    }
    this.#state = [...seedOrSnapshot.state];
    this.#drawCount = seedOrSnapshot.drawCount;
  }

  public get drawCount(): number {
    return this.#drawCount;
  }

  public nextUint32(_purpose: RngPurpose): number {
    const [s0, s1, s2, s3] = this.#state;
    const result = Math.imul(rotateLeft32(Math.imul(s1, 5) >>> 0, 7), 9) >>> 0;
    const temporary = (s1 << 9) >>> 0;

    let nextS2 = (s2 ^ s0) >>> 0;
    let nextS3 = (s3 ^ s1) >>> 0;
    const nextS1 = (s1 ^ nextS2) >>> 0;
    const nextS0 = (s0 ^ nextS3) >>> 0;
    nextS2 = (nextS2 ^ temporary) >>> 0;
    nextS3 = rotateLeft32(nextS3, 11);

    this.#state[0] = nextS0;
    this.#state[1] = nextS1;
    this.#state[2] = nextS2;
    this.#state[3] = nextS3;
    this.#drawCount += 1;
    return result;
  }

  public nextFloat01(purpose: RngPurpose): number {
    return this.nextUint32(purpose) / UINT32_RANGE;
  }

  public nextIntExclusive(maximum: number, purpose: RngPurpose): number {
    if (!Number.isInteger(maximum) || maximum < 1 || maximum > 0xffff_ffff) {
      throw new Error("Maximum must be an integer from 1 through 2^32-1");
    }
    const rejectionThreshold = UINT32_RANGE % maximum;
    let value: number;
    do {
      value = this.nextUint32(purpose);
    } while (value < rejectionThreshold);
    return value % maximum;
  }

  public chooseIndex(count: number, purpose: RngPurpose): number {
    return this.nextIntExclusive(count, purpose);
  }

  public shuffleInPlace<T>(values: T[], purpose: RngPurpose): void {
    for (let index = values.length - 1; index > 0; index -= 1) {
      const replacement = this.nextIntExclusive(index + 1, purpose);
      [values[index], values[replacement]] = [
        values[replacement] as T,
        values[index] as T,
      ];
    }
  }

  public snapshot(): RngSnapshot {
    return Object.freeze({
      algorithm: RNG_ALGORITHM_VERSION,
      state: Object.freeze([...this.#state]) as readonly [number, number, number, number],
      drawCount: this.#drawCount,
    });
  }
}
