import { expect, test } from "bun:test"
import { fp } from "../src/footprinter"

test("pushbutton honors explicit outer diameter (od) for plated holes and courtyard", () => {
  const elements = fp.string("pushbutton_id1mm_od2.2mm").circuitJson()
  let holeCount = 0
  let courtyardWidth = 0
  let courtyardHeight = 0
  for (const element of elements) {
    if (element.type === "pcb_plated_hole" && element.shape === "circle") {
      holeCount++
      expect(element.hole_diameter).toBeCloseTo(1)
      expect(element.outer_diameter).toBeCloseTo(2.2)
    } else if (element.type === "pcb_courtyard_rect") {
      courtyardWidth = element.width
      courtyardHeight = element.height
    }
  }
  expect(holeCount).toBe(4)
  expect(courtyardWidth).toBeCloseTo(4.5 + 2.2 + 1)
  expect(courtyardHeight).toBeCloseTo(6.5 + 2.2 + 1)
  expect(() => fp.string("pushbutton_id1.5mm_od1.2mm").circuitJson()).toThrow()
})
