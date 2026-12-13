import { expect, test } from "bun:test"
import type { PcbPlatedHole, PcbSilkscreenPath } from "circuit-json"
import { convertCircuitJsonToPcbSvg } from "circuit-to-svg"
import { fp } from "../src/footprinter"

type Point = { x: number; y: number }

const getDistanceToSegment = (point: Point, segment: [Point, Point]) => {
  const [start, end] = segment
  const dx = end.x - start.x
  const dy = end.y - start.y
  const lengthSquared = dx * dx + dy * dy
  const t =
    lengthSquared === 0
      ? 0
      : Math.max(
          0,
          Math.min(
            1,
            ((point.x - start.x) * dx + (point.y - start.y) * dy) /
              lengthSquared,
          ),
        )
  return Math.hypot(point.x - (start.x + t * dx), point.y - (start.y + t * dy))
}

const getSmallestSilkscreenToPadGap = (footprintString: string) => {
  const circuitJson = fp.string(footprintString).circuitJson()
  const holes = circuitJson.filter(
    (element): element is PcbPlatedHole =>
      element.type === "pcb_plated_hole" && element.shape === "circle",
  )
  const silkscreenPaths = circuitJson.filter(
    (element): element is PcbSilkscreenPath =>
      element.type === "pcb_silkscreen_path",
  )
  let smallestGap = Number.POSITIVE_INFINITY
  for (const path of silkscreenPaths) {
    for (let i = 0; i + 1 < path.route.length; i++) {
      for (const hole of holes) {
        if (!("outer_diameter" in hole)) continue
        const gap =
          getDistanceToSegment(hole, [path.route[i]!, path.route[i + 1]!]) -
          hole.outer_diameter / 2 -
          path.stroke_width / 2
        smallestGap = Math.min(smallestGap, gap)
      }
    }
  }
  return smallestGap
}

test("potentiometer silkscreen stays off the pads", () => {
  for (const footprintString of [
    "potentiometer",
    "potentiometer_ca14_h2.5",
    "potentiometer_ca14_h5",
    "potentiometer_ca14_h4_od2.34_id1.3",
  ]) {
    expect(getSmallestSilkscreenToPadGap(footprintString)).toBeGreaterThan(0.19)
  }

  const circuitJson = fp.string("potentiometer").circuitJson()
  const svgContent = convertCircuitJsonToPcbSvg(circuitJson)
  expect(svgContent).toMatchSvgSnapshot(
    import.meta.path,
    "potentiometer-silkscreen-clearance",
  )
})
