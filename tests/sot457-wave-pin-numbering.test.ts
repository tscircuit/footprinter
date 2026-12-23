import { expect, test } from "bun:test"
import type { PcbSmtPad } from "circuit-json"
import { convertCircuitJsonToPcbSvg } from "circuit-to-svg"
import { fp } from "../src/footprinter"

test("sot457_wave numbers pins counter-clockwise from top-left", () => {
  const soup = fp.string("sot457_wave").circuitJson()
  const pads = soup.filter((el): el is PcbSmtPad => el.type === "pcb_smtpad")

  const padByPin: Record<string, PcbSmtPad> = {}
  for (const pad of pads) {
    const pin = pad.port_hints?.[0]
    if (pin) padByPin[pin] = pad
  }

  expect(pads).toHaveLength(6)

  expect(padByPin["1"]).toMatchObject({
    shape: "rect",
    x: -1.475,
    y: 1.475,
  })
  expect(padByPin["2"]).toMatchObject({
    shape: "pill",
    x: -1.475,
    y: 0,
  })
  expect(padByPin["3"]).toMatchObject({
    shape: "rect",
    x: -1.475,
    y: -1.475,
  })
  expect(padByPin["4"]).toMatchObject({
    shape: "rect",
    x: 1.475,
    y: -1.475,
  })
  expect(padByPin["5"]).toMatchObject({
    shape: "pill",
    x: 1.475,
    y: 0,
  })
  expect(padByPin["6"]).toMatchObject({
    shape: "rect",
    x: 1.475,
    y: 1.475,
  })

  expect(
    convertCircuitJsonToPcbSvg(soup, { showCourtyards: true }),
  ).toMatchSvgSnapshot(import.meta.path, "sot457-wave-pin-numbering")
})
