import { describe, expect, test } from "bun:test"
import { createCapsuleOutline } from "../src/helpers/capsule-outline"
import { generateCircleArcs } from "../src/helpers/generateCircleArcs"
import { getGridRowLabel } from "../src/helpers/grid-row-label"
import { createRectUnionOutline } from "../src/helpers/rect-union-outline"

describe("getGridRowLabel", () => {
  test("rejects negative, non-integer, or non-finite row indices and empty alphabets", () => {
    expect(() => getGridRowLabel(-1)).toThrow(RangeError)
    expect(() => getGridRowLabel(1.5)).toThrow(RangeError)
    expect(() => getGridRowLabel(Number.NaN)).toThrow(RangeError)
    expect(() => getGridRowLabel(Number.POSITIVE_INFINITY)).toThrow(RangeError)
    expect(() => getGridRowLabel(0, "")).toThrow(RangeError)
  })

  test("continues generating valid JEDEC labels for non-negative integer rows", () => {
    expect(getGridRowLabel(0)).toBe("A")
    expect(getGridRowLabel(19)).toBe("Y")
    expect(getGridRowLabel(20)).toBe("AA")
  })
})

describe("generateCircleArcs", () => {
  test("rejects non-positive or non-finite radius and segmentLength", () => {
    expect(() => generateCircleArcs(0, 0, 0, 0, 0, 0.1)).toThrow(RangeError)
    expect(() => generateCircleArcs(0, 0, -2, 0, 0, 0.1)).toThrow(RangeError)
    expect(() => generateCircleArcs(0, 0, Number.NaN, 0, 0, 0.1)).toThrow(
      RangeError,
    )
    expect(() => generateCircleArcs(0, 0, 2, 0, 0, 0)).toThrow(RangeError)
    expect(() => generateCircleArcs(0, 0, 2, 0, 0, -0.1)).toThrow(RangeError)
    expect(() => generateCircleArcs(0, 0, 2, 0, 0, Number.NaN)).toThrow(
      RangeError,
    )
  })
})

describe("createCapsuleOutline", () => {
  test("rejects NaN, non-finite coordinates/dimensions, and non-integer arcSegmentCount", () => {
    expect(() =>
      createCapsuleOutline({
        centerX: Number.NaN,
        centerY: 0,
        straightHalfLength: 1,
        radius: 1,
      }),
    ).toThrow()

    expect(() =>
      createCapsuleOutline({
        centerX: 0,
        centerY: 0,
        straightHalfLength: Number.NaN,
        radius: 1,
      }),
    ).toThrow()

    expect(() =>
      createCapsuleOutline({
        centerX: 0,
        centerY: 0,
        straightHalfLength: 1,
        radius: Number.POSITIVE_INFINITY,
      }),
    ).toThrow()

    expect(() =>
      createCapsuleOutline({
        centerX: 0,
        centerY: 0,
        straightHalfLength: 1,
        radius: 1,
        arcSegmentCount: 2.5,
      }),
    ).toThrow()

    expect(() =>
      createCapsuleOutline({
        centerX: 0,
        centerY: 0,
        straightHalfLength: 1,
        radius: 1,
        arcSegmentCount: Number.NaN,
      }),
    ).toThrow()
  })
})

describe("createRectUnionOutline", () => {
  test("rejects NaN and non-finite rectangle bounds", () => {
    expect(() =>
      createRectUnionOutline([
        { minX: Number.NaN, maxX: 2, minY: -1, maxY: 1 },
        { minX: -1, maxX: 1, minY: -2, maxY: 2 },
      ]),
    ).toThrow()

    expect(() =>
      createRectUnionOutline([
        { minX: -2, maxX: Number.POSITIVE_INFINITY, minY: -1, maxY: 1 },
        { minX: -1, maxX: 1, minY: -2, maxY: 2 },
      ]),
    ).toThrow()
  })
})
