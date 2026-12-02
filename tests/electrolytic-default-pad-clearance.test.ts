import { expect, test } from "bun:test"
import type { PcbPlatedHole } from "circuit-json"
import { convertCircuitJsonToPcbSvg } from "circuit-to-svg"
import { fp } from "../src/footprinter"

const getHoles = (footprint: string) => {
  const circuitJson = fp.string(footprint).circuitJson()
  const holes = circuitJson.filter(
    (element): element is PcbPlatedHole => element.type === "pcb_plated_hole",
  )
  return { circuitJson, holes }
}

const getPadGap = (first: PcbPlatedHole, second: PcbPlatedHole) => {
  const [left, right] = first.x <= second.x ? [first, second] : [second, first]
  return right.x - getPadHalfWidth(right) - (left.x + getPadHalfWidth(left))
}

const getMinimumPadGap = (holes: PcbPlatedHole[]) => {
  let minimum = Number.POSITIVE_INFINITY
  for (let first = 0; first < holes.length; first += 1) {
    for (let second = first + 1; second < holes.length; second += 1) {
      minimum = Math.min(minimum, getPadGap(holes[first]!, holes[second]!))
    }
  }
  return minimum
}

const getPadHalfWidth = (hole: PcbPlatedHole) => {
  if (hole.shape === "circle") return hole.outer_diameter / 2
  if (hole.shape === "circular_hole_with_rect_pad") {
    return hole.rect_pad_width / 2
  }
  throw new Error(`unexpected plated hole shape: ${hole.shape}`)
}

const getHoleDiameter = (hole: PcbPlatedHole) => {
  if ("hole_diameter" in hole) return hole.hole_diameter
  throw new Error(`unexpected plated hole shape: ${hole.shape}`)
}

test("electrolytic_d5mm_p2mm uses KiCad radial pad sizes", () => {
  const footprint = "electrolytic_d5mm_p2mm"
  const { circuitJson, holes } = getHoles(footprint)

  expect(holes).toHaveLength(2)
  for (const hole of holes) {
    expect(getHoleDiameter(hole)).toBeCloseTo(0.8, 6)
    expect(getPadHalfWidth(hole) * 2).toBeCloseTo(1.6, 6)
  }
  expect(getMinimumPadGap(holes)).toBeCloseTo(0.4, 6)
  expect(convertCircuitJsonToPcbSvg(circuitJson)).toMatchSvgSnapshot(
    import.meta.path,
    footprint,
  )
})

test("electrolytic explicit id and od stay authoritative", () => {
  const odFootprint = "electrolytic_d5mm_p2mm_od1.8mm"
  const od = getHoles(odFootprint)
  for (const hole of od.holes) {
    expect(getHoleDiameter(hole)).toBeCloseTo(1, 6)
    expect(getPadHalfWidth(hole) * 2).toBeCloseTo(1.8, 6)
  }
  expect(getMinimumPadGap(od.holes)).toBeCloseTo(0.2, 6)
  expect(convertCircuitJsonToPcbSvg(od.circuitJson)).toMatchSvgSnapshot(
    import.meta.path,
    odFootprint,
  )

  const idFootprint = "electrolytic_d5mm_p2mm_id0.6mm"
  const id = getHoles(idFootprint)
  for (const hole of id.holes) {
    expect(getHoleDiameter(hole)).toBeCloseTo(0.6, 6)
    expect(getPadHalfWidth(hole) * 2).toBeCloseTo(1.6, 6)
  }
  expect(getMinimumPadGap(id.holes)).toBeCloseTo(0.4, 6)
  expect(convertCircuitJsonToPcbSvg(id.circuitJson)).toMatchSvgSnapshot(
    import.meta.path,
    idFootprint,
  )
})
