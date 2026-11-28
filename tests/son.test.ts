import { test, expect } from "bun:test"
import { convertCircuitJsonToPcbSvg } from "circuit-to-svg"
import { fp } from "../src/footprinter"

test("son8", () => {
  const circuitJson = fp.string("son8").circuitJson()
  const svgContent = convertCircuitJsonToPcbSvg(circuitJson)
  expect(svgContent).toMatchSvgSnapshot(import.meta.path, "son8")
})

test("son8_w3.0mm_h3.0mm_p0.65mm", () => {
  const circuitJson = fp.string("son8_w3.0mm_h3.0mm_p0.65mm").circuitJson()
  const svgContent = convertCircuitJsonToPcbSvg(circuitJson)
  expect(svgContent).toMatchSvgSnapshot(
    import.meta.path,
    "son8_w3.0mm_h3.0mm_p0.65mm",
  )
})

test("son8_p0.75mm_h3.2mm", () => {
  const circuitJson = fp.string("son8_p0.75mm_h3.2mm").circuitJson()
  const svgContent = convertCircuitJsonToPcbSvg(circuitJson)
  expect(svgContent).toMatchSvgSnapshot(import.meta.path, "son8_p0.75mm_h3.2mm")
})

test("son8_h3.0mm_pl0.7mm", () => {
  const circuitJson = fp.string("son8_h3.0mm_pl0.7mm").circuitJson()
  const svgContent = convertCircuitJsonToPcbSvg(circuitJson)
  expect(svgContent).toMatchSvgSnapshot(import.meta.path, "son8_h3.0mm_pl0.7mm")
})

test("son8_ep", () => {
  const circuitJson = fp.string("son8_ep").circuitJson()
  const svgContent = convertCircuitJsonToPcbSvg(circuitJson)
  expect(svgContent).toMatchSvgSnapshot(import.meta.path, "son8_ep")
})

test("son8_ep_w3.0mm_h3.0mm_p0.65mm", () => {
  const circuitJson = fp.string("son8_ep_w3.0mm_h3.0mm_p0.65mm").circuitJson()
  const svgContent = convertCircuitJsonToPcbSvg(circuitJson)
  expect(svgContent).toMatchSvgSnapshot(
    import.meta.path,
    "son8_ep_w3.0mm_h3.0mm_p0.65mm",
  )
})

test("son8_ep_p0.75mm_h3.2mm", () => {
  const circuitJson = fp.string("son8_ep_p0.75mm_h3.2mm").circuitJson()
  const svgContent = convertCircuitJsonToPcbSvg(circuitJson)
  expect(svgContent).toMatchSvgSnapshot(
    import.meta.path,
    "son8_ep_p0.75mm_h3.2mm",
  )
})

test("son8_ep_h3.0mm_pl0.7mm_epw1.5mm_eph1.7mm", () => {
  const circuitJson = fp
    .string("son8_ep_h3.0mm_pl0.7mm_epw1.5mm_eph1.7mm")
    .circuitJson()
  const svgContent = convertCircuitJsonToPcbSvg(circuitJson)
  expect(svgContent).toMatchSvgSnapshot(
    import.meta.path,
    "son8_ep_h3.0mm_pl0.7mm_epw1.5mm_eph1.7mm",
  )
})
test("son6", () => {
  const circuitJson = fp.string("son6").circuitJson()
  const svgContent = convertCircuitJsonToPcbSvg(circuitJson)
  expect(svgContent).toMatchSvgSnapshot(import.meta.path, "son6")
})

test("son8 and son6 number right-column pins counter-clockwise (bottom to top)", () => {
  const pads8 = fp
    .string("son8")
    .circuitJson()
    .filter((el: any) => el.type === "pcb_smtpad") as any[]
  const pin8 = (n: string) => pads8.find((p) => p.port_hints?.includes(n))
  expect(pin8("1").x).toBeLessThan(0)
  expect(pin8("1").y).toBeCloseTo(0.75, 5)
  expect(pin8("4").y).toBeCloseTo(-0.75, 5)
  expect(pin8("5").x).toBeGreaterThan(0)
  expect(pin8("5").y).toBeCloseTo(-0.75, 5)
  expect(pin8("8").y).toBeCloseTo(0.75, 5)

  const pads6 = fp
    .string("son6")
    .circuitJson()
    .filter((el: any) => el.type === "pcb_smtpad") as any[]
  const pin6 = (n: string) => pads6.find((p) => p.port_hints?.includes(n))
  expect(pin6("4").x).toBeGreaterThan(0)
  expect(pin6("4").y).toBeCloseTo(-0.5, 5)
  expect(pin6("6").y).toBeCloseTo(0.5, 5)
})
