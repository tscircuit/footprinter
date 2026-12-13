import { expect, test } from "bun:test"
import type { PcbSilkscreenPath } from "circuit-json"
import { convertCircuitJsonToPcbSvg } from "circuit-to-svg"
import { fp } from "../src/footprinter"

test("qfn16 draws both lines of the pin 1 corner", () => {
  const circuitJson = fp.string("qfn16").circuitJson()
  const pin1CornerLines = circuitJson.filter(
    (element): element is PcbSilkscreenPath =>
      element.type === "pcb_silkscreen_path" &&
      (element.pcb_silkscreen_path_id === "pcb_silkscreen_path_top-left_1" ||
        element.pcb_silkscreen_path_id === "pcb_silkscreen_path_top-left_2"),
  )

  expect(pin1CornerLines.map((line) => line.stroke_width)).toEqual([0.1, 0.1])

  const svgContent = convertCircuitJsonToPcbSvg(circuitJson)
  expect(svgContent).toMatchSvgSnapshot(import.meta.path, "qfn16-pin1-corner")
})
