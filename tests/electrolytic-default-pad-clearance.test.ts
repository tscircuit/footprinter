import { expect, test } from "bun:test"
import type { PcbPlatedHole } from "circuit-json"
import { convertCircuitJsonToPcbSvg } from "circuit-to-svg"
import { fp } from "../src/footprinter"

const getMinimumPadGap = (holes: PcbPlatedHole[]) => {
  let minimum = Infinity
  for (let first = 0; first < holes.length; first += 1) {
    for (let second = first + 1; second < holes.length; second += 1) {
      minimum = Math.min(minimum, getPadGap(holes[first]!, holes[second]!))
    }
  }
  return minimum
}

const getPadGap = (first: PcbPlatedHole, second: PcbPlatedHole) => {
  const [left, right] = first.x <= second.x ? [first, second] : [second, first]
  return right.x - getPadHalfWidth(right) - (left.x + getPadHalfWidth(left))
}

const getPadHalfWidth = (hole: PcbPlatedHole) => {
  if (hole.shape === "circle") return hole.outer_diameter / 2
  if (hole.shape === "circular_hole_with_rect_pad") {
    return hole.rect_pad_width / 2
  }
  throw new Error(`unexpected plated hole shape: ${hole.shape}`)
}

test("electrolytic_d5mm_p2mm default pads touch", () => {
  const footprint = "electrolytic_d5mm_p2mm"
  const circuitJson = fp.string(footprint).circuitJson()
  const holes = circuitJson.filter(
    (element): element is PcbPlatedHole => element.type === "pcb_plated_hole",
  )

  expect(holes).toHaveLength(2)
  expect(getMinimumPadGap(holes)).toBeCloseTo(0, 6)
  expect(convertCircuitJsonToPcbSvg(circuitJson)).toMatchSvgSnapshot(
    import.meta.path,
    footprint,
  )
})
