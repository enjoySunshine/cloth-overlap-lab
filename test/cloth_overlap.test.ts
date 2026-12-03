import { describe, it, expect } from "vitest";
import { union, intersection, diff, xor } from "../index";
import type { MultiPolygon, Position, Ring } from "../index";

/**
 * The two stage cloths and the operations between them, all checked on the
 * same stage: the overlap, the union ring with its eight corners, both
 * differences, the symmetric difference, two cloths that never touch, and a
 * small cloth cut out of a large one, leaving a hole wound the other way.
 */

const clothA: MultiPolygon = [
  [
    [
      [0, 0],
      [10, 0],
      [10, 6],
      [0, 6],
      [0, 0],
    ],
  ],
];

const clothB: MultiPolygon = [
  [
    [
      [6, 2],
      [14, 2],
      [14, 9],
      [6, 9],
      [6, 2],
    ],
  ],
];

const clothC: MultiPolygon = [
  [
    [
      [0, 0],
      [4, 0],
      [4, 4],
      [0, 4],
      [0, 0],
    ],
  ],
];

const clothD: MultiPolygon = [
  [
    [
      [6, 0],
      [10, 0],
      [10, 4],
      [6, 4],
      [6, 0],
    ],
  ],
];

const clothE: MultiPolygon = [
  [
    [
      [0, 0],
      [8, 0],
      [8, 8],
      [0, 8],
      [0, 0],
    ],
  ],
];

const clothF: MultiPolygon = [
  [
    [
      [2, 2],
      [6, 2],
      [6, 6],
      [2, 6],
      [2, 2],
    ],
  ],
];

/** Shoelace area of a closed ring, positive counter-clockwise. */
function area(ring: Ring): number {
  let sum = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    sum += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1];
  }
  return sum / 2;
}

/** Area of a multipolygon: exteriors minus holes. */
function areaOf(multiPolygon: MultiPolygon): number {
  let sum = 0;
  for (const polygon of multiPolygon) {
    sum += area(polygon[0]);
    for (let i = 1; i < polygon.length; i++) sum += area(polygon[i]);
  }
  return sum;
}

/** A ring without its repeated closing point. */
function corners(ring: Ring): Position[] {
  return ring.slice(0, -1);
}

const unionRing: Ring = [
  [0, 0],
  [10, 0],
  [10, 2],
  [14, 2],
  [14, 9],
  [6, 9],
  [6, 6],
  [0, 6],
  [0, 0],
];

const aMinusB: Ring = [
  [0, 0],
  [10, 0],
  [10, 2],
  [6, 2],
  [6, 6],
  [0, 6],
  [0, 0],
];

const bMinusA: Ring = [
  [6, 6],
  [10, 6],
  [10, 2],
  [14, 2],
  [14, 9],
  [6, 9],
  [6, 6],
];

const eMinusFExterior: Ring = [
  [0, 0],
  [8, 0],
  [8, 8],
  [0, 8],
  [0, 0],
];

// The inner hole of E minus F: F's first move is towards x = 6, the hole's
// first move is towards y = 6, so the hole runs the other way round.
const eMinusFHole: Ring = [
  [2, 2],
  [2, 6],
  [6, 6],
  [6, 2],
  [2, 2],
];

describe("cloth A and cloth B on the same stage", () => {
  it("overlap in a single 4 by 4 square of area 16", () => {
    const overlap = intersection(clothA, clothB);
    expect(overlap).toEqual([
      [
        [
          [6, 2],
          [10, 2],
          [10, 6],
          [6, 6],
          [6, 2],
        ],
      ],
    ]);
    expect(areaOf(overlap)).toBe(16);
  });

  it("join into one ring of eight corners with area 100", () => {
    const joined = union(clothA, clothB);
    expect(joined).toEqual([[unionRing]]);
    expect(joined).toHaveLength(1);
    expect(corners(joined[0][0])).toHaveLength(8);
    expect(new Set(corners(joined[0][0]).map(String)).size).toBe(8);
    expect(areaOf(joined)).toBe(100);
    // 60 + 56 - 16
    expect(areaOf(joined)).toBe(areaOf(clothA) + areaOf(clothB) - areaOf(intersection(clothA, clothB)));
  });

  it("leave six corners when B is cut out of A, area 44", () => {
    const remaining = diff(clothA, clothB);
    expect(remaining).toEqual([[aMinusB]]);
    expect(areaOf(remaining)).toBe(44);
    expect(areaOf(remaining)).toBe(areaOf(clothA) - 16);
  });

  it("leave another six corners when A is cut out of B, area 40", () => {
    const remaining = diff(clothB, clothA);
    expect(remaining).toEqual([[bMinusA]]);
    expect(areaOf(remaining)).toBe(40);
    expect(areaOf(remaining)).toBe(areaOf(clothB) - 16);
  });

  it("interleave as the two separate differences, never as one ring", () => {
    const interleaved = xor(clothA, clothB);
    expect(interleaved).toEqual([[aMinusB], [bMinusA]]);
    // Not one connected ring
    expect(interleaved).toHaveLength(2);
    expect(areaOf(interleaved)).toBe(84);
    expect(areaOf(interleaved)).toBe(areaOf(diff(clothA, clothB)) + areaOf(diff(clothB, clothA)));
    // The joined ring is larger by exactly the overlap both sides lost
    expect(areaOf(union(clothA, clothB)) - areaOf(interleaved)).toBe(16);
  });
});

describe("cloth C and cloth D, which do not touch", () => {
  it("share no cloth at all", () => {
    expect(intersection(clothC, clothD)).toEqual([]);
  });

  it("join as two cloths that keep their own four corners", () => {
    const joined = union(clothC, clothD);
    expect(joined).toEqual([clothC[0], clothD[0]]);
    expect(joined).toHaveLength(2);
    expect(areaOf(joined)).toBe(32);
  });

  it("leave C untouched when D is cut out of it, and the same the other way", () => {
    expect(diff(clothC, clothD)).toEqual([clothC[0]]);
    expect(diff(clothD, clothC)).toEqual([clothD[0]]);
    expect(areaOf(diff(clothC, clothD))).toBe(16);
    expect(areaOf(diff(clothD, clothC))).toBe(16);
  });
});

describe("cloth F cut out of the large cloth E", () => {
  it("keeps E's exterior of area 64 and opens a hole of signed area -16", () => {
    const remaining = diff(clothE, clothF);
    expect(remaining).toEqual([[eMinusFExterior, eMinusFHole]]);
    expect(remaining).toHaveLength(1);
    expect(remaining[0]).toHaveLength(2);
    expect(area(remaining[0][0])).toBe(64);
    // The hole stays at -16: its ring runs the opposite way and is kept as such
    expect(area(remaining[0][1])).toBe(-16);
    expect(Math.sign(area(remaining[0][1]))).toBe(-Math.sign(area(remaining[0][0])));
    expect(areaOf(remaining)).toBe(48);
  });

  it("show only E's exterior when the two are joined, with no inner hole", () => {
    const joined = union(clothE, clothF);
    expect(joined).toEqual([[eMinusFExterior]]);
    expect(joined[0]).toHaveLength(1);
    expect(areaOf(joined)).toBe(64);
  });

  it("overlap F exactly", () => {
    expect(intersection(clothE, clothF)).toEqual([clothF[0]]);
    expect(areaOf(intersection(clothE, clothF))).toBe(16);
  });
});
