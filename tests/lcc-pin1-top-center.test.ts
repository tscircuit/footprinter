import { expect, test } from "bun:test"
import { convertCircuitJsonToPcbSvg } from "circuit-to-svg"
import { fp } from "../src/footprinter"

const getPadCenters = (def: string) => {
  const pads = fp
    .string(def)
    .circuitJson()
    .filter((e) => e.type === "pcb_smtpad") as any[]
  return Object.fromEntries(
    pads.map((pad) => [
      pad.port_hints![0],
      { x: Number(pad.x.toFixed(3)), y: Number(pad.y.toFixed(3)) },
    ]),
  )
}

// Expected pin locations follow KiCad's PLCC-68_24.2x24.2mm_P1.27mm (pin 1
// at the middle of the top side, counter-clockwise), mirrored to y-up.
test("lcc numbers pins counter-clockwise from the top center pad", () => {
  const def = "lcc68_w24.2_h24.2_p1.27mm"
  const pads = getPadCenters(def)
  const top = pads["1"]!.y

  expect(pads["1"]).toEqual({ x: 0, y: top })
  expect(pads["2"]).toEqual({ x: -1.27, y: top })
  expect(pads["9"]).toEqual({ x: -10.16, y: top })
  expect(pads["10"]).toEqual({ x: -top, y: 10.16 })
  expect(pads["26"]).toEqual({ x: -top, y: -10.16 })
  expect(pads["27"]).toEqual({ x: -10.16, y: -top })
  expect(pads["43"]).toEqual({ x: 10.16, y: -top })
  expect(pads["44"]).toEqual({ x: top, y: -10.16 })
  expect(pads["60"]).toEqual({ x: top, y: 10.16 })
  expect(pads["61"]).toEqual({ x: 10.16, y: top })
  expect(pads["68"]).toEqual({ x: 1.27, y: top })

  const lcc20 = getPadCenters("lcc20_p1.27mm")
  expect(lcc20["1"]!.x).toBe(0)
  expect(lcc20["2"]!.x).toBe(-1.27)
  expect(lcc20["20"]!.x).toBe(1.27)
  expect(lcc20["1"]!.y).toBe(lcc20["2"]!.y)

  // KiCad PLCC-32_11.4x14.0mm_P1.27mm: 7 pins on top, pins 30 to 4
  const lcc32 = getPadCenters("lcc32_p1.27mm_topbottompins7_leftrightpins9")
  const top32 = lcc32["1"]!.y
  expect(lcc32["1"]).toEqual({ x: 0, y: top32 })
  expect(lcc32["4"]).toEqual({ x: -3.81, y: top32 })
  expect(lcc32["30"]).toEqual({ x: 3.81, y: top32 })
  expect(lcc32["5"]!.y).toBeLessThan(top32)

  const svgContent = convertCircuitJsonToPcbSvg(
    fp.string("lcc32_p1.27mm_topbottompins7_leftrightpins9").circuitJson(),
  )
  expect(svgContent).toMatchSvgSnapshot(
    import.meta.path,
    "lcc32_p1.27mm_topbottompins7_leftrightpins9",
  )
})
