import { expect, test } from "bun:test"
import type { PcbPlatedHole } from "circuit-json"
import { convertCircuitJsonToPcbSvg } from "circuit-to-svg"
import { fp } from "../src/footprinter"

const roundMm = (mm: number | undefined) =>
  mm === undefined ? undefined : Number(mm.toFixed(4))

const getPlatedHoles = (footprintString: string) =>
  fp
    .string(footprintString)
    .circuitJson()
    .filter(
      (element): element is PcbPlatedHole => element.type === "pcb_plated_hole",
    )
    .map((hole) => ({
      x: roundMm(hole.x),
      y: roundMm(hole.y),
      holeDiameter: roundMm(
        "hole_diameter" in hole ? hole.hole_diameter : undefined,
      ),
    }))

test("dip8_w0.3in_p0.1in places pins like dip8_w7.62mm_p2.54mm", () => {
  expect(getPlatedHoles("dip8_w0.3in_p0.1in")).toEqual(
    getPlatedHoles("dip8_w7.62mm_p2.54mm"),
  )
  expect(getPlatedHoles("dip8_id0.04in_od0.06in")).toEqual(
    getPlatedHoles("dip8_id1.016mm_od1.524mm"),
  )

  const circuitJson = fp.string("dip8_w0.3in_p0.1in").circuitJson()
  const svgContent = convertCircuitJsonToPcbSvg(circuitJson)
  expect(svgContent).toMatchSvgSnapshot(import.meta.path, "dip8_w0.3in_p0.1in")
})
