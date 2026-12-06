import { expect, test } from "bun:test"
import { convertCircuitJsonToPcbSvg } from "circuit-to-svg"
import { fp } from "../src/footprinter"

test("tripad default configuration emits 3 non-overlapping pads, silkscreen, and courtyard", () => {
  const circuitJson = fp.string("tripad").circuitJson()
  const pads = circuitJson.filter((el) => el.type === "pcb_smtpad")
  const silkPaths = circuitJson.filter(
    (el) => el.type === "pcb_silkscreen_path",
  )
  const silkTexts = circuitJson.filter(
    (el) => el.type === "pcb_silkscreen_text",
  )
  const courtyard = circuitJson.find((el) => el.type === "pcb_courtyard_rect")

  expect(pads).toHaveLength(3)
  expect(pads).toMatchObject([
    {
      port_hints: ["1"],
      shape: "rect",
      x: -1.5,
      y: 0.95,
      width: 1,
      height: 0.8,
      layer: "top",
    },
    {
      port_hints: ["3"],
      shape: "rect",
      x: -1.5,
      y: -0.95,
      width: 1,
      height: 0.8,
      layer: "top",
    },
    {
      port_hints: ["2"],
      shape: "rect",
      x: 1.25,
      y: 0,
      width: 1.5,
      height: 2,
      layer: "top",
    },
  ])

  expect(silkPaths.length).toBeGreaterThanOrEqual(3)
  expect(silkTexts).toHaveLength(1)
  expect(courtyard).toBeDefined()
  if (courtyard?.type === "pcb_courtyard_rect") {
    expect(courtyard.width).toBeGreaterThan(4)
    expect(courtyard.height).toBeGreaterThan(3)
  }

  expect(fp.getFootprintNames()).toContain("tripad")
  expect(fp.string("tripad").json()).toMatchObject({
    fn: "tripad",
    w: 4,
    h: 3,
    p: 1.9,
    pw: 1,
    ph: 0.8,
    lw: 1.5,
    lh: 2,
  })

  const svg = convertCircuitJsonToPcbSvg(circuitJson, { showCourtyards: true })
  expect(svg).toContain("<svg")
})

test("tripad string and builder APIs honor custom dimensions, units, and courtyard", () => {
  const fromString = fp
    .string(
      "tripad_w5mm_h4mm_p2.2mm_pw1.1mm_ph0.9mm_lw1.8mm_lh2.4mm_cyw6mm_cyh5mm",
    )
    .circuitJson()
  const fromBuilder = fp()
    .tripad()
    .w("5mm")
    .h("4mm")
    .p("2.2mm")
    .pw("1.1mm")
    .ph("0.9mm")
    .lw("1.8mm")
    .lh("2.4mm")
    .cyw("6mm")
    .cyh("5mm")
    .circuitJson()

  expect(fromString).toEqual(fromBuilder)

  const pads = fromString.filter((el) => el.type === "pcb_smtpad")
  expect(pads).toMatchObject([
    { port_hints: ["1"], x: -1.95, y: 1.1, width: 1.1, height: 0.9 },
    { port_hints: ["3"], x: -1.95, y: -1.1, width: 1.1, height: 0.9 },
    { port_hints: ["2"], x: 1.6, y: 0, width: 1.8, height: 2.4 },
  ])

  const courtyard = fromString.find((el) => el.type === "pcb_courtyard_rect")
  expect(courtyard).toMatchObject({ width: 6, height: 5 })
})

test("tripad respects base modifiers (nosilkscreen, norefdes, rounded, origin)", () => {
  const fromString = fp
    .string("tripad_nosilkscreen_norefdes_rounded0.1mm")
    .circuitJson()
  expect(
    fromString.filter((el) => el.type.startsWith("pcb_silkscreen_")),
  ).toHaveLength(0)

  const circuitJson = fp()
    .tripad()
    .nosilkscreen()
    .rounded("0.1mm")
    .origin("pin1")
    .circuitJson()

  const silkElements = circuitJson.filter((el) =>
    el.type.startsWith("pcb_silkscreen_"),
  )
  expect(silkElements).toHaveLength(0)

  const pads = circuitJson.filter((el) => el.type === "pcb_smtpad")
  expect(pads).toHaveLength(3)
  for (const pad of pads) {
    if (pad.type === "pcb_smtpad" && pad.shape === "rect") {
      expect(pad.corner_radius).toBeCloseTo(0.1)
    }
  }
  const pin1 = pads.find(
    (p) => p.type === "pcb_smtpad" && p.port_hints?.includes("1"),
  )
  expect(pin1).toMatchObject({ x: 0, y: 0 })
})

test("tripad rejects invalid or overlapping pad geometry", () => {
  expect(() => fp.string("tripad_p0.8_ph0.8").circuitJson()).toThrow(
    "pitch 'p' must exceed left pad height 'ph'",
  )
  expect(() => fp.string("tripad_w2.5_pw1_lw1.5").circuitJson()).toThrow(
    "width 'w' must exceed combined pad widths 'pw + lw'",
  )
  expect(() => fp.string("tripad_pw0").circuitJson()).toThrow(
    "'pw' must be positive",
  )
})
