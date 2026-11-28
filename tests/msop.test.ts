import { test, expect } from "bun:test"
import { convertCircuitJsonToPcbSvg } from "circuit-to-svg"
import { fp } from "../src/footprinter"
import type { AnyCircuitElement } from "circuit-json"

test("msop8", () => {
  const circuitJson = fp.string("msop8").circuitJson()
  const svgContent = convertCircuitJsonToPcbSvg(circuitJson)
  expect(svgContent).toMatchSvgSnapshot(import.meta.path, "msop8")
})

test("msop8_w3.10mm_h3.32mm_p0.65mm", () => {
  const circuitJson = fp.string("msop8_w3.10mm_h3.32mm_p0.65mm").circuitJson()
  const svgContent = convertCircuitJsonToPcbSvg(circuitJson)
  expect(svgContent).toMatchSvgSnapshot(
    import.meta.path,
    "msop8_w3.10mm_h3.32mm_p0.65mm",
  )
})

test("msop8_p0.75mm", () => {
  const circuitJson = fp.string("msop8_p0.75mm").circuitJson()
  const svgContent = convertCircuitJsonToPcbSvg(circuitJson)
  expect(svgContent).toMatchSvgSnapshot(import.meta.path, "msop8_p0.75mm")
})

test("msop8_h3.32mm_pl1.63mm_pw0.4mm_p0.8mm", () => {
  const circuitJson = fp
    .string("msop8_h3.32mm_pl1.63mm_pw0.4mm_p0.8mm")
    .circuitJson()
  const svgContent = convertCircuitJsonToPcbSvg(circuitJson)
  expect(svgContent).toMatchSvgSnapshot(
    import.meta.path,
    "msop8_h3.32mm_pl1.63mm_pw0.4mm_p0.8mm",
  )
})

test("msop10", () => {
  const circuitJson = fp.string("msop10").circuitJson() as AnyCircuitElement[]
  const svgContent = convertCircuitJsonToPcbSvg(circuitJson)
  expect(svgContent).toMatchSvgSnapshot(import.meta.path, "msop10")
})

test("msop12", () => {
  const circuitJson = fp.string("msop12").circuitJson() as AnyCircuitElement[]
  const svgContent = convertCircuitJsonToPcbSvg(circuitJson)
  expect(svgContent).toMatchSvgSnapshot(import.meta.path, "msop12")
})

test("msop16", () => {
  const circuitJson = fp.string("msop16").circuitJson() as AnyCircuitElement[]
  const svgContent = convertCircuitJsonToPcbSvg(circuitJson)
  expect(svgContent).toMatchSvgSnapshot(import.meta.path, "msop16")
})

test("msop8 and msop10 number right-column pins counter-clockwise (bottom to top)", () => {
  const pads8 = fp
    .string("msop8")
    .circuitJson()
    .filter((el: any) => el.type === "pcb_smtpad") as any[]
  const pin8 = (n: string) => pads8.find((p) => p.port_hints?.includes(n))
  expect(pin8("1").x).toBeLessThan(0)
  expect(pin8("1").y).toBeCloseTo(0.975, 5)
  expect(pin8("4").y).toBeCloseTo(-0.975, 5)
  expect(pin8("5").x).toBeGreaterThan(0)
  expect(pin8("5").y).toBeCloseTo(-0.975, 5)
  expect(pin8("8").y).toBeCloseTo(0.975, 5)

  const pads10 = fp
    .string("msop10")
    .circuitJson()
    .filter((el: any) => el.type === "pcb_smtpad") as any[]
  const pin10 = (n: string) => pads10.find((p) => p.port_hints?.includes(n))
  expect(pin10("6").y).toBeCloseTo(-1, 5)
  expect(pin10("10").y).toBeCloseTo(1, 5)
})
