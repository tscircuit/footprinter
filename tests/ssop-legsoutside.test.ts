import { expect, test } from "bun:test"
import { cju } from "@tscircuit/circuit-json-util"
import { fp } from "../src/footprinter"

test("ssop legsoutside places pads outside body width and aligns with courtyard", () => {
  const defaultElements = fp.string("ssop8_w3.9mm").circuitJson()
  const legsOutsideElements = fp
    .string("ssop8_w3.9mm_legsoutside")
    .circuitJson()
  const builderElements = fp().ssop(8).w("3.9mm").legsoutside().circuitJson()

  expect(builderElements).toEqual(legsOutsideElements)

  const defaultPads = cju(defaultElements).pcb_smtpad.list()
  const legsOutsidePads = cju(legsOutsideElements).pcb_smtpad.list()
  const silkscreen = cju(legsOutsideElements).pcb_silkscreen_path.list()[0]
  const courtyard = cju(legsOutsideElements).pcb_courtyard_outline.list()[0]

  if (
    defaultPads[0]?.shape !== "rect" ||
    legsOutsidePads[0]?.shape !== "rect" ||
    !silkscreen ||
    !courtyard
  ) {
    throw new Error("Expected SSOP pads, silkscreen, and courtyard")
  }

  expect(defaultPads[0].x).toBeCloseTo(-2.05)
  expect(legsOutsidePads[0].x).toBeCloseTo(-2.5)

  const silkMaxX = Math.max(...silkscreen.route.map((pt) => Math.abs(pt.x)))
  const courtyardMaxX = Math.max(
    ...courtyard.outline.map((pt) => Math.abs(pt.x)),
  )

  for (const pad of legsOutsidePads) {
    if (pad.shape !== "rect") continue
    const padInnerX = Math.abs(pad.x) - pad.width / 2
    const padOuterX = Math.abs(pad.x) + pad.width / 2
    expect(padInnerX).toBeCloseTo(1.95)
    expect(padInnerX).toBeGreaterThan(silkMaxX)
    expect(courtyardMaxX - padOuterX).toBeCloseTo(0.25)
  }
})
