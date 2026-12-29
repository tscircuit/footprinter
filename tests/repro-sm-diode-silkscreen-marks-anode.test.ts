import { expect, test } from "bun:test"
import type { PcbSilkscreenPath } from "circuit-json"
import { convertCircuitJsonToPcbSvg } from "circuit-to-svg"
import { fp } from "../src/footprinter"

for (const name of ["sma", "smb", "smc", "smf"]) {
  test.failing(`${name} silkscreen bar is on the cathode side`, async () => {
    const circuitJson = fp.string(name).circuitJson()

    await expect(convertCircuitJsonToPcbSvg(circuitJson)).toMatchSvgSnapshot(
      import.meta.path,
      `${name}-silkscreen-cathode-pin2`,
    )

    const silkscreen = circuitJson.find(
      (element): element is PcbSilkscreenPath =>
        element.type === "pcb_silkscreen_path",
    )!
    // Pin 2 is the cathode by default, and its pad is on the right
    expect(silkscreen.route[1]!.x).toBeGreaterThan(0)
  })
}
