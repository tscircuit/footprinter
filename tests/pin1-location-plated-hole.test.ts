import { expect, test } from "bun:test"
import { cju } from "@tscircuit/circuit-json-util"
import { convertCircuitJsonToPcbSvg } from "circuit-to-svg"
import { fp } from "../src/footprinter"
import { applyPin1Location } from "../src/helpers/apply-pin1-location"

test("pin1location rotates rectangular-pad plated holes and hole offsets using schema fields", async () => {
  const positioned = fp
    .string("jst4_ph_pin1location(bottomside,right)")
    .circuitJson()
  const [pin1] = cju(positioned).pcb_plated_hole.list()
  expect(pin1).toBeDefined()
  if (!pin1 || pin1.shape !== "circular_hole_with_rect_pad") return

  expect(pin1.rect_ccw_rotation).toBe(90)
  expect("ccw_rotation" in pin1).toBe(false)

  const rotatedCustom = applyPin1Location(
    [
      {
        type: "pcb_plated_hole",
        pcb_plated_hole_id: "ph1",
        shape: "circular_hole_with_rect_pad",
        hole_shape: "circle",
        pad_shape: "rect",
        x: -2,
        y: 0,
        hole_diameter: 0.8,
        rect_pad_width: 1.4,
        rect_pad_height: 2.2,
        hole_offset_x: 0.3,
        hole_offset_y: 0,
        layers: ["top", "bottom"],
        port_hints: ["1"],
      },
      {
        type: "pcb_plated_hole",
        pcb_plated_hole_id: "ph2",
        shape: "pill_hole_with_rect_pad",
        hole_shape: "pill",
        pad_shape: "rect",
        x: 2,
        y: 0,
        hole_width: 0.8,
        hole_height: 1.6,
        rect_pad_width: 1.4,
        rect_pad_height: 2.4,
        hole_offset_x: 0,
        hole_offset_y: 0.25,
        layers: ["top", "bottom"],
        port_hints: ["2"],
      },
    ],
    ["bottomside", "right"],
  )
  expect(rotatedCustom[0]).toMatchObject({
    shape: "circular_hole_with_rect_pad",
    rect_ccw_rotation: 90,
    hole_offset_x: 0,
    hole_offset_y: 0.3,
  })
  expect(rotatedCustom[1]).toMatchObject({
    shape: "pill_hole_with_rect_pad",
    hole_width: 1.6,
    hole_height: 0.8,
    rect_pad_width: 2.4,
    rect_pad_height: 1.4,
    hole_offset_x: -0.25,
    hole_offset_y: 0,
  })

  await expect(convertCircuitJsonToPcbSvg(positioned)).toMatchSvgSnapshot(
    import.meta.path,
  )
})
