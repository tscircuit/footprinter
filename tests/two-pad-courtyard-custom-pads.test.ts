import { expect, test } from "bun:test"
import type { PcbCourtyardRect, PcbSmtPad } from "circuit-json"
import { convertCircuitJsonToPcbSvg } from "circuit-to-svg"
import { fp } from "../src/footprinter"

const twoPadFootprintNames = [
  "melf",
  "micromelf",
  "minimelf",
  "sma",
  "smb",
  "smbf",
  "smc",
  "smf",
  "sod110",
  "sod123",
  "sod123f",
  "sod123fl",
  "sod123w",
  "sod128",
  "sod323",
  "sod323f",
  "sod323fl",
  "sod323w",
  "sod523",
  "sod723",
  "sod80",
  "sod882",
  "sod882d",
]

const hasPadOutsideCourtyard = (footprintString: string) => {
  const circuitJson = fp.string(footprintString).circuitJson()
  const courtyard = circuitJson.find(
    (element): element is PcbCourtyardRect =>
      element.type === "pcb_courtyard_rect",
  )
  if (!courtyard) return true
  return circuitJson
    .filter((element): element is PcbSmtPad => element.type === "pcb_smtpad")
    .some(
      (pad) =>
        "width" in pad &&
        (Math.abs(pad.x - courtyard.center.x) + pad.width / 2 >
          courtyard.width / 2 + 1e-6 ||
          Math.abs(pad.y - courtyard.center.y) + pad.height / 2 >
            courtyard.height / 2 + 1e-6),
    )
}

test("two-pad courtyards cover pads with a custom pitch or pad size", () => {
  const footprintsWithPadsOutsideCourtyard = twoPadFootprintNames
    .flatMap((name) => [`${name}_p6mm`, `${name}_pl3mm`, `${name}_pw3mm`])
    .filter(hasPadOutsideCourtyard)

  expect(footprintsWithPadsOutsideCourtyard).toEqual([])
})

test("sod123_p6mm courtyard covers both pads", () => {
  const circuitJson = fp.string("sod123_p6mm").circuitJson()
  const svgContent = convertCircuitJsonToPcbSvg(circuitJson, {
    showCourtyards: true,
  })
  expect(svgContent).toMatchSvgSnapshot(
    import.meta.path,
    "sod123_p6mm-courtyard",
  )
})
