import { expect, test } from "bun:test"
import { convertCircuitJsonToPcbSvg } from "circuit-to-svg"
import { fp } from "../src/footprinter"

test("pinrow preserves underscores inside a silkscreen label", () => {
  const definition =
    "pinrow2_silkscreenlabel(J_USB (rev_A))_missing(2)_nopinlabels"
  const footprint = fp.string(definition)
  const circuitJson = footprint.circuitJson()

  expect(
    circuitJson
      .filter((element) => element.type === "pcb_silkscreen_text")
      .map((element) => element.text),
  ).toEqual(["J_USB (rev_A)"])
  expect(footprint.json()).toMatchObject({ missing: [2] })
  expect(convertCircuitJsonToPcbSvg(circuitJson)).toMatchSvgSnapshot(
    import.meta.path,
    "pinrow-silkscreen-label",
  )
})
