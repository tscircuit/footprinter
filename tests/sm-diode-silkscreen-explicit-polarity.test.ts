import { expect, test } from "bun:test"
import type { PcbSilkscreenPath } from "circuit-json"
import { convertCircuitJsonToPcbSvg } from "circuit-to-svg"
import { fp } from "../src/footprinter"

for (const name of ["sma", "smb", "smc", "smf"]) {
  test(`${name} silkscreen bar moves to pin 1 when it is the cathode`, async () => {
    const circuitJson = fp.string(`${name}_cathodepin1`).circuitJson()

    await expect(convertCircuitJsonToPcbSvg(circuitJson)).toMatchSvgSnapshot(
      import.meta.path,
      `${name}-silkscreen-cathode-pin1`,
    )

    const silkscreen = circuitJson.find(
      (element): element is PcbSilkscreenPath =>
        element.type === "pcb_silkscreen_path",
    )!
    expect(silkscreen.route[1]!.x).toBeLessThan(0)
  })
}
