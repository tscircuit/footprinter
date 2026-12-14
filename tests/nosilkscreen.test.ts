import { expect, test } from "bun:test"
import type { AnyCircuitElement } from "circuit-json"
import { fp } from "src/footprinter"
import { applyNoSilkscreen } from "src/helpers/apply-nosilkscreen"

test("nosilkscreen removes all silkscreen elements", () => {
  const baseFootprint = fp()
    .bga(8)
    .w("4mm")
    .h("4mm")
    .grid("3x3")
    .p(1)
    .circuitJson()

  expect(baseFootprint.some((el) => el.type.startsWith("pcb_silkscreen"))).toBe(
    true,
  )

  const noSilkscreenFootprint = fp()
    .bga(8)
    .w("4mm")
    .h("4mm")
    .grid("3x3")
    .p(1)
    .nosilkscreen(true)
    .circuitJson()

  expect(
    noSilkscreenFootprint.some((el) => el.type.startsWith("pcb_silkscreen")),
  ).toBe(false)
})

test("applyNoSilkscreen strips all pcb_silkscreen_* element types while keeping non-silkscreen elements", () => {
  const elements = [
    {
      type: "pcb_smtpad",
      pcb_smtpad_id: "pad_1",
      shape: "rect",
      x: 0,
      y: 0,
      width: 1,
      height: 1,
      layer: "top",
    },
    {
      type: "pcb_silkscreen_path",
      pcb_silkscreen_path_id: "sp_1",
      pcb_component_id: "",
      layer: "top",
      route: [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
      ],
      stroke_width: 0.1,
    },
    {
      type: "pcb_silkscreen_text",
      pcb_silkscreen_text_id: "st_1",
      pcb_component_id: "",
      layer: "top",
      text: "REF",
      anchor_position: { x: 0, y: 1 },
      anchor_alignment: "center",
      font: "tscircuit2024",
      font_size: 0.5,
    },
    {
      type: "pcb_silkscreen_line",
      pcb_silkscreen_line_id: "sl_1",
      pcb_component_id: "",
      layer: "top",
      x1: 0,
      y1: 0,
      x2: 1,
      y2: 1,
      stroke_width: 0.1,
    },
    {
      type: "pcb_silkscreen_rect",
      pcb_silkscreen_rect_id: "sr_1",
      pcb_component_id: "",
      layer: "top",
      center: { x: 0, y: 0 },
      width: 2,
      height: 2,
      stroke_width: 0.1,
    },
    {
      type: "pcb_silkscreen_circle",
      pcb_silkscreen_circle_id: "sc_1",
      pcb_component_id: "",
      layer: "top",
      center: { x: 0, y: 0 },
      radius: 0.5,
      stroke_width: 0.1,
    },
    {
      type: "pcb_silkscreen_oval",
      pcb_silkscreen_oval_id: "so_1",
      pcb_component_id: "",
      layer: "top",
      center: { x: 0, y: 0 },
      radius_x: 1,
      radius_y: 0.5,
    },
    {
      type: "pcb_silkscreen_pill",
      pcb_silkscreen_pill_id: "spill_1",
      pcb_component_id: "",
      layer: "top",
      center: { x: 0, y: 0 },
      width: 2,
      height: 1,
    },
    {
      type: "pcb_courtyard_rect",
      pcb_courtyard_rect_id: "cr_1",
      pcb_component_id: "",
      layer: "top",
      center: { x: 0, y: 0 },
      width: 3,
      height: 3,
    },
  ] as AnyCircuitElement[]

  const filtered = applyNoSilkscreen(elements, { nosilkscreen: true })
  expect(filtered.map((el) => el.type)).toEqual([
    "pcb_smtpad",
    "pcb_courtyard_rect",
  ])
})
