import { expect, test } from "bun:test"
import type { AnyCircuitElement } from "circuit-json"
import { fp } from "src/footprinter"
import { addThermalVias } from "src/helpers/create-thermal-vias"

test("thermalvias rejects multi-via grids where pitch is smaller than outer diameter", () => {
  expect(() =>
    fp
      .string(
        "qfn64_thermalpad6.3x6.3mm_thermalvias2x2_thermalviapitch0.4mm_thermalviaid0.3mm_thermalviaod0.6mm",
      )
      .circuitJson(),
  ).toThrow("thermalviapitch must be greater than or equal to thermalviaod")
})

test("thermalvias allows single 1x1 via regardless of pitch and touching pitch equal to outer diameter", () => {
  const singleVia = fp
    .string(
      "qfn64_thermalpad6.3x6.3mm_thermalvias1x1_thermalviapitch0.2mm_thermalviaid0.3mm_thermalviaod0.6mm",
    )
    .circuitJson()
    .filter((el) => el.type === "pcb_via")
  expect(singleVia).toHaveLength(1)

  const touchingVias = fp
    .string(
      "qfn64_thermalpad6.3x6.3mm_thermalvias2x2_thermalviapitch0.6mm_thermalviaid0.3mm_thermalviaod0.6mm",
    )
    .circuitJson()
    .filter((el) => el.type === "pcb_via")
  expect(touchingVias).toHaveLength(4)
})

test("addThermalVias rejects non-rectangular thermalpad without width/height instead of bypassing bounds", () => {
  const elements = [
    {
      type: "pcb_smtpad",
      pcb_smtpad_id: "tp_1",
      shape: "circle",
      x: 0,
      y: 0,
      radius: 0.1,
      layer: "top",
      port_hints: ["thermalpad"],
    },
  ] as AnyCircuitElement[]

  expect(() =>
    addThermalVias(elements, {
      thermalvias: { x: 2, y: 2 },
      thermalviapitch: 1,
      thermalviaid: 0.3,
      thermalviaod: 0.6,
    }),
  ).toThrow("thermal via grid must fit inside thermalpad")
})
