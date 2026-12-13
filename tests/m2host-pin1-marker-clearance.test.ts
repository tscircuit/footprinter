import { expect, test } from "bun:test"
import type { PcbSilkscreenPath, PcbSmtPad } from "circuit-json"
import { convertCircuitJsonToPcbSvg } from "circuit-to-svg"
import { fp } from "../src/footprinter"

test("m2host pin 1 marker stays off the top pads", () => {
  const circuitJson = fp.string("m2host").circuitJson()
  const pin1Marker = circuitJson.find(
    (element): element is PcbSilkscreenPath =>
      element.type === "pcb_silkscreen_path" &&
      element.pcb_silkscreen_path_id === "pin_marker_1",
  )!
  const halfStroke = pin1Marker.stroke_width / 2
  const markerXs = pin1Marker.route.map((point) => point.x)
  const markerYs = pin1Marker.route.map((point) => point.y)
  const markerBounds = {
    minX: Math.min(...markerXs) - halfStroke,
    maxX: Math.max(...markerXs) + halfStroke,
    minY: Math.min(...markerYs) - halfStroke,
    maxY: Math.max(...markerYs) + halfStroke,
  }

  const topPads = circuitJson.filter(
    (element): element is PcbSmtPad =>
      element.type === "pcb_smtpad" && element.layer === "top",
  )
  const smallestGap = Math.min(
    ...topPads.map((pad) => {
      if (!("width" in pad)) return Number.POSITIVE_INFINITY
      const gapX = Math.max(
        pad.x - pad.width / 2 - markerBounds.maxX,
        markerBounds.minX - (pad.x + pad.width / 2),
      )
      const gapY = Math.max(
        pad.y - pad.height / 2 - markerBounds.maxY,
        markerBounds.minY - (pad.y + pad.height / 2),
      )
      return Math.max(gapX, gapY)
    }),
  )
  expect(smallestGap).toBeGreaterThan(0.19)

  const svgContent = convertCircuitJsonToPcbSvg(circuitJson)
  expect(svgContent).toMatchSvgSnapshot(import.meta.path, "m2host-pin1-marker")
})
