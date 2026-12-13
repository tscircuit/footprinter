import type { AnyCircuitElement, PcbCourtyardRect } from "circuit-json"

const COURTYARD_CLEARANCE_MM = 0.25
const COURTYARD_GRID_MM = 0.05

const roundUpToCourtyardGrid = (mm: number) =>
  Number(
    (Math.ceil(mm / COURTYARD_GRID_MM - 1e-9) * COURTYARD_GRID_MM).toFixed(2),
  )

const getPadReach = (pads: AnyCircuitElement[], axis: "x" | "y") => {
  let reach = Number.NEGATIVE_INFINITY
  for (const pad of pads) {
    if (pad.type !== "pcb_smtpad" || !("width" in pad)) continue
    const padSize = axis === "x" ? pad.width : pad.height
    reach = Math.max(reach, Math.abs(pad[axis]) + padSize / 2)
  }
  return reach
}

/**
 * Some footprints use a fixed courtyard size that fits their default pads.
 * When a custom pitch or pad size pushes a pad past that courtyard, grow the
 * courtyard so it keeps a 0.25 mm clearance around the pads. A courtyard that
 * already contains every pad is returned unchanged.
 */
export const expandCourtyardRectToPads = (
  courtyard: PcbCourtyardRect,
  pads: AnyCircuitElement[],
): PcbCourtyardRect => {
  const padReachX = getPadReach(pads, "x")
  const padReachY = getPadReach(pads, "y")
  const width =
    padReachX > courtyard.width / 2 + 1e-6
      ? 2 * roundUpToCourtyardGrid(padReachX + COURTYARD_CLEARANCE_MM)
      : courtyard.width
  const height =
    padReachY > courtyard.height / 2 + 1e-6
      ? 2 * roundUpToCourtyardGrid(padReachY + COURTYARD_CLEARANCE_MM)
      : courtyard.height
  return { ...courtyard, width, height }
}
