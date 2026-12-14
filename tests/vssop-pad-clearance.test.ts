import { expect, test } from "bun:test"
import { convertCircuitJsonToPcbSvg } from "circuit-to-svg"
import { fp } from "../src/footprinter"

for (const name of ["vssop8_pl2.6mm", "vssop10_w2.25mm"]) {
  test(`${name} keeps both pad rows inside the courtyard and clear of the pin 1 marker`, () => {
    const elements = fp.string(name).circuitJson()
    const courtyard = elements.find((e) => e.type === "pcb_courtyard_outline")!
    const marker = elements.find(
      (e) =>
        e.type === "pcb_silkscreen_path" &&
        e.pcb_silkscreen_path_id === "pin_marker_1",
    )
    if (marker?.type !== "pcb_silkscreen_path")
      throw new Error("Missing pin 1 marker")
    const markerEdge =
      Math.max(...marker.route.map((point) => point.x)) +
      marker.stroke_width / 2
    const xs = courtyard.outline.map((point) => point.x)
    const pads = elements.filter((e) => e.type === "pcb_smtpad")
    expect(pads).toHaveLength(name.startsWith("vssop8") ? 8 : 10)
    for (const pad of pads) {
      if (pad.shape !== "rect") throw new Error("Expected a rectangular pad")
      const left = pad.x - pad.width / 2
      const right = pad.x + pad.width / 2
      if (pad.port_hints?.includes("1")) expect(markerEdge).toBeLessThan(left)
      expect(left - Math.min(...xs)).toBeGreaterThanOrEqual(0.25 - 1e-9)
      expect(Math.max(...xs) - right).toBeGreaterThanOrEqual(0.25 - 1e-9)
    }
    expect(
      convertCircuitJsonToPcbSvg(elements, { showCourtyards: true }),
    ).toMatchSvgSnapshot(import.meta.path, name)
  })
}
