import { expect, test } from "bun:test"
import { cju } from "@tscircuit/circuit-json-util"
import type { AnyCircuitElement } from "circuit-json"
import { fp } from "../src/footprinter"
import { applyOrigin } from "../src/helpers/apply-origin"

test("bottomleft origin accounts for rectangular plated hole copper pad dimensions", () => {
  const circuitJson = fp
    .string("platedhole_d1mm_pd2.5mm_squarepad")
    .origin("bottomleft")
    .circuitJson()
  const [hole] = cju(circuitJson).pcb_plated_hole.list()
  if (!hole || hole.shape !== "circular_hole_with_rect_pad") {
    throw new Error("Expected rectangular pad plated hole")
  }
  expect(hole.x).toBeCloseTo(1.25, 10)
  expect(hole.y).toBeCloseTo(1.25, 10)
})

test("center origin preserves symmetry when pin 1 uses a square pad", () => {
  const baseline = fp.string("electrolytic").circuitJson()
  const centered = fp.string("electrolytic").origin("center").circuitJson()
  expect(centered).toEqual(baseline)
})

test("bottomleft origin accounts for pill plated hole outer dimensions", () => {
  const circuitJson = fp.string("usbmicro").origin("bottomleft").circuitJson()
  const db = cju(circuitJson)
  const minHoleLeft = Math.min(
    ...db.pcb_plated_hole.list().map((hole) => {
      if (hole.shape === "pill" || hole.shape === "oval") {
        return hole.x - hole.outer_width / 2
      }
      return hole.x
    }),
  )
  expect(minHoleLeft).toBeCloseTo(0, 10)
})

test("bottomleft origin handles rotated pill pads and polygon-pad plated holes", () => {
  const elements: AnyCircuitElement[] = [
    {
      type: "pcb_smtpad",
      pcb_smtpad_id: "pill_1",
      shape: "rotated_pill",
      layer: "top",
      port_hints: ["1"],
      x: 2,
      y: 1,
      width: 4,
      height: 1,
      radius: 0.5,
      ccw_rotation: 90,
    },
    {
      type: "pcb_plated_hole",
      pcb_plated_hole_id: "ph_poly_1",
      shape: "hole_with_polygon_pad",
      hole_shape: "circle",
      hole_diameter: 0.8,
      hole_offset_x: 0,
      hole_offset_y: 0,
      x: -1,
      y: 0,
      ccw_rotation: 90,
      layers: ["top", "bottom"],
      port_hints: ["2"],
      pad_outline: [
        { x: -1, y: -2 },
        { x: 1, y: -2 },
        { x: 1, y: 2 },
        { x: -1, y: 2 },
      ],
    },
  ]
  const shifted = applyOrigin(elements, "bottomleft")
  const db = cju(shifted)
  const [pad] = db.pcb_smtpad.list()
  const [hole] = db.pcb_plated_hole.list()
  if (!pad || pad.shape === "polygon" || !hole) {
    throw new Error("Expected shifted pad and hole")
  }
  expect(pad.x).toBeCloseTo(5, 10)
  expect(pad.y).toBeCloseTo(2, 10)
  expect(hole.x).toBeCloseTo(2, 10)
  expect(hole.y).toBeCloseTo(1, 10)
})
