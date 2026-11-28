import type { PcbPlatedHole } from "circuit-json"

type RightAngleRotation = 0 | 90 | 180 | 270

export function rotatePlatedHole(
  hole: PcbPlatedHole,
  rotation: RightAngleRotation,
): PcbPlatedHole {
  const norm = ((rotation % 360) + 360) % 360

  switch (hole.shape) {
    case "oval":
    case "pill":
      return {
        ...hole,
        ccw_rotation: (((hole.ccw_rotation + rotation) % 360) + 360) % 360,
      }
    case "circular_hole_with_rect_pad": {
      const ox = hole.hole_offset_x
      const oy = hole.hole_offset_y
      const rx =
        rotation === 90
          ? -oy
          : rotation === 180
            ? -ox
            : rotation === 270
              ? oy
              : ox
      const ry =
        rotation === 90
          ? ox
          : rotation === 180
            ? -oy
            : rotation === 270
              ? -ox
              : oy
      return {
        ...hole,
        hole_offset_x: rx || 0,
        hole_offset_y: ry || 0,
        rect_ccw_rotation:
          ((((hole.rect_ccw_rotation ?? 0) + rotation) % 360) + 360) % 360,
      }
    }
    case "pill_hole_with_rect_pad": {
      const ox = hole.hole_offset_x
      const oy = hole.hole_offset_y
      const rx =
        rotation === 90
          ? -oy
          : rotation === 180
            ? -ox
            : rotation === 270
              ? oy
              : ox
      const ry =
        rotation === 90
          ? ox
          : rotation === 180
            ? -oy
            : rotation === 270
              ? -ox
              : oy
      const swapAxes = norm === 90 || norm === 270
      return {
        ...hole,
        hole_offset_x: rx || 0,
        hole_offset_y: ry || 0,
        hole_width: swapAxes ? hole.hole_height : hole.hole_width,
        hole_height: swapAxes ? hole.hole_width : hole.hole_height,
        rect_pad_width: swapAxes ? hole.rect_pad_height : hole.rect_pad_width,
        rect_pad_height: swapAxes ? hole.rect_pad_width : hole.rect_pad_height,
      }
    }
    case "rotated_pill_hole_with_rect_pad": {
      const ox = hole.hole_offset_x
      const oy = hole.hole_offset_y
      const rx =
        rotation === 90
          ? -oy
          : rotation === 180
            ? -ox
            : rotation === 270
              ? oy
              : ox
      const ry =
        rotation === 90
          ? ox
          : rotation === 180
            ? -oy
            : rotation === 270
              ? -ox
              : oy
      return {
        ...hole,
        hole_offset_x: rx || 0,
        hole_offset_y: ry || 0,
        hole_ccw_rotation:
          (((hole.hole_ccw_rotation + rotation) % 360) + 360) % 360,
        rect_ccw_rotation:
          (((hole.rect_ccw_rotation + rotation) % 360) + 360) % 360,
      }
    }
    case "hole_with_polygon_pad":
      return {
        ...hole,
        ccw_rotation:
          ((((hole.ccw_rotation ?? 0) + rotation) % 360) + 360) % 360,
      }
    case "circle":
      return hole
  }
}
