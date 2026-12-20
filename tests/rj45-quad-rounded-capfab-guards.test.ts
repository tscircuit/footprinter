import { describe, expect, test } from "bun:test"
import type { AnyCircuitElement, PcbCourtyardRect } from "circuit-json"
import { rj45 } from "../src/fn/rj45"
import { applyRounded } from "../src/helpers/apply-rounded"
import { createFabricationNoteCapacitor } from "../src/helpers/create-fabrication-note-capacitor"
import { getQuadPinMap } from "../src/helpers/get-quad-pin-map"

describe("rj45 validation and courtyard bounds", () => {
  test("rejects invalid num_pins values instead of silently coercing to 10", () => {
    expect(() =>
      rj45({
        fn: "rj45",
        num_pins: 8 as any,
      }),
    ).toThrow()

    expect(() =>
      rj45({
        fn: "rj45",
        num_pins: 12 as any,
      }),
    ).toThrow()
  })

  test("includes wide signal pins in the horizontal courtyard bounds", () => {
    const { circuitJson } = rj45({
      fn: "rj45",
      p: "3mm",
      shieldx: "4mm",
      holex: "4mm",
      w: "10mm",
    })
    const courtyard = circuitJson.find(
      (element): element is PcbCourtyardRect =>
        element.type === "pcb_courtyard_rect",
    )
    expect(courtyard).toBeDefined()
    // Outermost signal pin center is 3.5 * 3 = 10.5mm, outer radius = 1.524 / 2 = 0.762mm
    // Required half-width with 0.25mm clearance is 10.5 + 0.762 + 0.25 = 11.512mm => width >= 23.024mm
    expect(courtyard!.width).toBeGreaterThanOrEqual(23.0)
  })
})

describe("getQuadPinMap guards", () => {
  test("keeps pin_map sentinel and bounds valid when a side has zero pins", () => {
    const mapFromEmptyLeft = getQuadPinMap({
      num_pins: 8,
      sidePinCounts: { left: 0, bottom: 4, right: 0, top: 4 },
      startingpin: ["leftside", "bottompin"],
    })
    expect(mapFromEmptyLeft[0]).toBe(-1)
    expect(mapFromEmptyLeft).toHaveLength(9)
    expect(mapFromEmptyLeft.slice(1).sort((a, b) => a - b)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8,
    ])

    const mapFromEmptyTop = getQuadPinMap({
      num_pins: 8,
      sidePinCounts: { left: 4, bottom: 2, right: 2, top: 0 },
      startingpin: ["topside", "rightpin"],
    })
    expect(mapFromEmptyTop[0]).toBe(-1)
    expect(mapFromEmptyTop).toHaveLength(9)
    expect(mapFromEmptyTop.slice(1).sort((a, b) => a - b)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8,
    ])
  })
})

describe("applyRounded guards", () => {
  test("never assigns negative or NaN corner/border radii when pad dimensions are invalid or undefined", () => {
    const elements = [
      {
        type: "pcb_smtpad",
        pcb_smtpad_id: "pad1",
        shape: "rect",
        x: 0,
        y: 0,
        width: -2,
        height: 1,
        layer: "top",
      },
      {
        type: "pcb_plated_hole",
        pcb_plated_hole_id: "hole1",
        shape: "circular_hole_with_rect_pad",
        x: 0,
        y: 0,
        hole_diameter: 0.5,
        hole_shape: "circle",
        pad_shape: "rect",
        rect_pad_width: undefined,
        rect_pad_height: 1,
        layers: ["top", "bottom"],
      },
    ] as unknown as AnyCircuitElement[]

    const result = applyRounded(elements, 0.2)
    const pad = result[0] as any
    const hole = result[1] as any

    expect(pad.corner_radius).toBe(0)
    expect(hole.rect_border_radius).toBeUndefined()
  })
})

describe("createFabricationNoteCapacitor guards", () => {
  test("returns empty array for coinciding or non-finite pad centers", () => {
    expect(
      createFabricationNoteCapacitor({ x: 1, y: 1 }, { x: 1, y: 1 }),
    ).toEqual([])
    expect(
      createFabricationNoteCapacitor({ x: Number.NaN, y: 0 }, { x: 1, y: 0 }),
    ).toEqual([])
  })
})
