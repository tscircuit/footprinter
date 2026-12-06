import { expect, test } from "bun:test"
import type { PcbSmtPadCircle, PcbSmtPadRect } from "circuit-json"
import { convertCircuitJsonToPcbSvg } from "circuit-to-svg"
import { fp } from "../src/footprinter"

const getRectPadsByPin = (
  elements: ReturnType<typeof fp.string> extends { circuitJson: () => infer R }
    ? R
    : never,
) => {
  const byPin = new Map<string, PcbSmtPadRect>()
  for (const el of elements) {
    if (el.type === "pcb_smtpad" && el.shape === "rect") {
      byPin.set(el.port_hints?.[0] ?? "", el)
    }
  }
  return byPin
}

test("customsmd3 symmetric rect pads with topmost, center2centerdist, and edge2edgedist", () => {
  const circuitJson = fp
    .string(
      "customsmd3_sym_eqsz_w1.2mm_h0.8mm_topmost1_leftmost2_rightmost3_center2centerdist(vert,1,2,2.4mm)_edge2edgedist(horz,2,3,1mm)",
    )
    .circuitJson()

  const pads = getRectPadsByPin(circuitJson)
  expect(pads.size).toBe(3)

  const p1 = pads.get("1")!
  const p2 = pads.get("2")!
  const p3 = pads.get("3")!

  expect(p1.width).toBeCloseTo(1.2, 5)
  expect(p1.height).toBeCloseTo(0.8, 5)
  expect(p2.width).toBeCloseTo(1.2, 5)
  expect(p3.width).toBeCloseTo(1.2, 5)

  // Pin 1 is topmost, symmetric in X, 2.4mm vertical center-to-center from pin 2
  expect(p1.x).toBeCloseTo(0, 5)
  expect(p1.y - p2.y).toBeCloseTo(2.4, 5)
  expect(p2.y).toBeCloseTo(p3.y, 5)

  // Edge-to-edge horizontal gap between pin 2 and pin 3 is 1.0mm
  expect(p2.x).toBeLessThan(p3.x)
  const edgeGap = p3.x - p3.width / 2 - (p2.x + p2.width / 2)
  expect(edgeGap).toBeCloseTo(1.0, 5)

  // Includes {REF} silkscreen text
  expect(
    circuitJson.some(
      (el) => el.type === "pcb_silkscreen_text" && el.text === "{REF}",
    ),
  ).toBe(true)

  const svg = convertCircuitJsonToPcbSvg(circuitJson)
  expect(svg).toContain("pcb-pad")
})

test("customsmd3 circular pads with r, leftmost, and vertical edge2edgedist", () => {
  const circuitJson = fp
    .string(
      "customsmd3_sym_eqsz_r0.5mm_leftmost1_center2centerdist(horz,1,2,2.5mm)_edge2edgedist(vert,2,3,1mm)",
    )
    .circuitJson()

  const pads = new Map<string, PcbSmtPadCircle>()
  for (const el of circuitJson) {
    if (el.type === "pcb_smtpad" && el.shape === "circle") {
      pads.set(el.port_hints?.[0] ?? "", el)
    }
  }
  expect(pads.size).toBe(3)

  const p1 = pads.get("1")!
  const p2 = pads.get("2")!
  const p3 = pads.get("3")!

  expect(p1.radius).toBeCloseTo(0.5, 5)
  expect(p2.radius).toBeCloseTo(0.5, 5)
  expect(p3.radius).toBeCloseTo(0.5, 5)

  // Pin 1 is leftmost apex centered in Y, 2.5mm horizontally from pins 2 & 3
  expect(p1.y).toBeCloseTo(0, 5)
  expect(p2.x - p1.x).toBeCloseTo(2.5, 5)
  expect(p2.x).toBeCloseTo(p3.x, 5)

  // Edge-to-edge vertical gap between circular pads 2 & 3 is 1.0mm (center dist = 1 + 2*0.5 = 2.0mm)
  const vertEdgeGap = Math.abs(p2.y - p3.y) - (p2.radius + p3.radius)
  expect(vertEdgeGap).toBeCloseTo(1.0, 5)
})

test("customsmd3 supports bottommost, rightmost, and fluent builder API", () => {
  const circuitJson = fp()
    .customsmd3()
    .sym(true)
    .eqsz(true)
    .w("1mm")
    .h("0.6mm")
    .bottommost(2)
    .rightmost(3)
    .center2centerdist("(vert,2,1,2mm)")
    .center2centerdist("(horz,1,3,3mm)")
    .circuitJson()

  const pads = getRectPadsByPin(circuitJson)
  expect(pads.size).toBe(3)

  const p1 = pads.get("1")!
  const p2 = pads.get("2")!
  const p3 = pads.get("3")!

  expect(p2.y).toBeLessThan(p1.y)
  expect(p1.y).toBeCloseTo(p3.y, 5)
  expect(p1.y - p2.y).toBeCloseTo(2.0, 5)
  expect(p3.x - p1.x).toBeCloseTo(3.0, 5)
  expect(p3.x).toBeGreaterThan(p1.x)
})

test("customsmd3 default bare string works and supports asymmetric horizontal offsets", () => {
  const bare = fp.string("customsmd3").circuitJson()
  expect(bare.filter((el) => el.type === "pcb_smtpad")).toHaveLength(3)

  const asym = fp
    .string(
      "customsmd3_w1mm_h1mm_topmost1_leftmost2_rightmost3_center2centerdist(vert,1,2,2mm)_center2centerdist(horz,1,2,1mm)_center2centerdist(horz,1,3,2.5mm)",
    )
    .circuitJson()

  const pads = getRectPadsByPin(asym)
  const p1 = pads.get("1")!
  const p2 = pads.get("2")!
  const p3 = pads.get("3")!

  expect(p1.x - p2.x).toBeCloseTo(1.0, 5)
  expect(p3.x - p1.x).toBeCloseTo(2.5, 5)
  expect(p1.y - p2.y).toBeCloseTo(2.0, 5)
})

test("customsmd3 accepts 3-arg distance shorthand and rejects invalid pins", () => {
  const shortForm = fp
    .string("customsmd3_center2centerdist(vert,1,2)_edge2edgedist(horz,2,3)")
    .circuitJson()
  expect(shortForm.filter((el) => el.type === "pcb_smtpad")).toHaveLength(3)

  expect(() => fp.string("customsmd3_leftmost4").circuitJson()).toThrow()
  expect(() =>
    fp.string("customsmd3_center2centerdist(vert,1,1,2mm)").circuitJson(),
  ).toThrow()
})
