import { expect, test } from "bun:test"
import type { PcbSmtPad } from "circuit-json"
import { convertCircuitJsonToPcbSvg } from "circuit-to-svg"
import { fp } from "../src/footprinter"

const getPadByPin = (pads: PcbSmtPad[], pin: number) =>
  pads.find((pad) => pad.port_hints?.includes(String(pin)))

test("lcc68", () => {
  const soup = fp.string("lcc68_w24.2_h24.2_p1.27mm").circuitJson()
  const svgContent = convertCircuitJsonToPcbSvg(soup)

  const pads = soup.filter(
    (element): element is PcbSmtPad =>
      element.type === "pcb_smtpad" && element.shape === "rect",
  )
  expect(pads).toHaveLength(68)

  const pin1 = getPadByPin(pads, 1)!
  const pin2 = getPadByPin(pads, 2)!
  const pin9 = getPadByPin(pads, 9)!
  const pin10 = getPadByPin(pads, 10)!
  const pin27 = getPadByPin(pads, 27)!
  const pin44 = getPadByPin(pads, 44)!
  const pin61 = getPadByPin(pads, 61)!
  const pin68 = getPadByPin(pads, 68)!

  expect(pin1.x).toBeCloseTo(0, 5)
  expect(pin1.y).toBeGreaterThan(10)
  expect(pin2.x).toBeCloseTo(-1.27, 5)
  expect(pin2.y).toBeCloseTo(pin1.y, 5)
  expect(pin9.x).toBeCloseTo(-10.16, 5)
  expect(pin9.y).toBeCloseTo(pin1.y, 5)
  expect(pin10.x).toBeLessThan(-10)
  expect(pin10.y).toBeCloseTo(10.16, 5)
  expect(pin27.x).toBeCloseTo(-10.16, 5)
  expect(pin27.y).toBeLessThan(-10)
  expect(pin44.x).toBeGreaterThan(10)
  expect(pin44.y).toBeCloseTo(-10.16, 5)
  expect(pin61.x).toBeCloseTo(10.16, 5)
  expect(pin61.y).toBeCloseTo(pin1.y, 5)
  expect(pin68.x).toBeCloseTo(1.27, 5)
  expect(pin68.y).toBeCloseTo(pin1.y, 5)

  expect(svgContent).toMatchSvgSnapshot(import.meta.path, "lcc68")
})

test("lcc32 places pin 1 at middle of top row and honors explicit startingpin", () => {
  const soup = fp
    .string("lcc32_tbpins7_lrpins9_w11.4_h14_p1.27mm")
    .circuitJson()
  const svgContent = convertCircuitJsonToPcbSvg(soup)
  const pads = soup.filter(
    (element): element is PcbSmtPad =>
      element.type === "pcb_smtpad" && element.shape === "rect",
  )
  expect(pads).toHaveLength(32)

  const maxY = Math.max(...pads.map((pad) => pad.y))
  const topRowPinsRightToLeft = pads
    .filter((pad) => Math.abs(pad.y - maxY) < 1e-6)
    .sort((a, b) => b.x - a.x)
    .map((pad) => Number(pad.port_hints?.[0]))
  expect(topRowPinsRightToLeft).toEqual([30, 31, 32, 1, 2, 3, 4])

  const customStartPads = fp
    .string("lcc20_w9_h9_p1.27mm_startingpin(leftside,toppin)")
    .circuitJson()
    .filter(
      (element): element is PcbSmtPad =>
        element.type === "pcb_smtpad" && element.shape === "rect",
    )
  const customPin1 = getPadByPin(customStartPads, 1)!
  expect(customPin1.x).toBeLessThan(-3)
  expect(customPin1.y).toBeCloseTo(2.54, 5)

  expect(svgContent).toMatchSvgSnapshot(import.meta.path, "lcc32")
})
