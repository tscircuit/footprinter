export type OriginMode =
  | "center"
  | "bottomleft"
  | "pin1"
  | "bottomcenter"
  | "centerbottom"
  | "topcenter"
  | "centertop"
  | "leftcenter"
  | "centerleft"
  | "rightcenter"
  | "centerright"

import type { AnyCircuitElement } from "circuit-json"
import { getCapsuleSpan } from "./get-capsule-span"
import { getRotatedRectSpan } from "./get-rotated-rect-span"

export const applyOrigin = (
  elements: AnyCircuitElement[],
  origin: OriginMode | undefined,
): AnyCircuitElement[] => {
  if (!origin) return elements

  const pads = elements.filter(
    (el) => el.type === "pcb_smtpad" || el.type === "pcb_plated_hole",
  ) as Array<any>

  if (pads.length === 0) return elements

  let minX = Number.POSITIVE_INFINITY
  let maxX = Number.NEGATIVE_INFINITY
  let minY = Number.POSITIVE_INFINITY
  let maxY = Number.NEGATIVE_INFINITY

  const updateBounds = (x: number, y: number, w = 0, h = 0) => {
    const left = x - w / 2
    const right = x + w / 2
    const bottom = y - h / 2
    const top = y + h / 2
    minX = Math.min(minX, left)
    maxX = Math.max(maxX, right)
    minY = Math.min(minY, bottom)
    maxY = Math.max(maxY, top)
  }

  for (const pad of pads) {
    if (pad.type === "pcb_smtpad") {
      if (pad.shape === "polygon") {
        for (const point of pad.points) updateBounds(point.x, point.y)
        continue
      }
      let w = pad.shape === "circle" ? pad.radius * 2 : pad.width
      let h = pad.shape === "circle" ? pad.radius * 2 : pad.height
      if (pad.shape === "rotated_rect") {
        ;[w, h] = getRotatedRectSpan({
          width: w,
          height: h,
          ccwRotation: pad.ccw_rotation,
        })
      } else if (pad.shape === "rotated_pill") {
        ;[w, h] = getCapsuleSpan({
          width: w,
          height: h,
          ccwRotation: pad.ccw_rotation,
        })
      }
      updateBounds(pad.x, pad.y, w, h)
    } else if (pad.type === "pcb_plated_hole") {
      if (pad.shape === "hole_with_polygon_pad") {
        const angle = ((pad.ccw_rotation ?? 0) * Math.PI) / 180
        const cos = Math.cos(angle)
        const sin = Math.sin(angle)
        for (const point of pad.pad_outline) {
          updateBounds(
            pad.x + point.x * cos - point.y * sin,
            pad.y + point.x * sin + point.y * cos,
          )
        }
      } else if (
        pad.shape === "circular_hole_with_rect_pad" ||
        pad.shape === "pill_hole_with_rect_pad" ||
        pad.shape === "rotated_pill_hole_with_rect_pad"
      ) {
        const [w, h] = getRotatedRectSpan({
          width: pad.rect_pad_width,
          height: pad.rect_pad_height,
          ccwRotation: pad.rect_ccw_rotation,
        })
        updateBounds(pad.x, pad.y, w, h)
      } else if (pad.shape === "pill") {
        const [w, h] = getCapsuleSpan({
          width: pad.outer_width,
          height: pad.outer_height,
          ccwRotation: pad.ccw_rotation,
        })
        updateBounds(pad.x, pad.y, w, h)
      } else if (pad.shape === "oval") {
        const angle = ((pad.ccw_rotation ?? 0) * Math.PI) / 180
        const cos = Math.cos(angle)
        const sin = Math.sin(angle)
        updateBounds(
          pad.x,
          pad.y,
          Math.hypot(pad.outer_width * cos, pad.outer_height * sin),
          Math.hypot(pad.outer_width * sin, pad.outer_height * cos),
        )
      } else {
        const d = pad.outer_diameter ?? pad.hole_diameter
        updateBounds(pad.x, pad.y, d, d)
      }
    }
  }

  let dx = 0
  let dy = 0
  switch (origin) {
    case "center":
      dx = (minX + maxX) / 2
      dy = (minY + maxY) / 2
      break
    case "bottomleft":
      dx = minX
      dy = minY
      break
    case "bottomcenter":
    case "centerbottom":
      dx = (minX + maxX) / 2
      dy = minY
      break
    case "topcenter":
    case "centertop":
      dx = (minX + maxX) / 2
      dy = maxY
      break
    case "leftcenter":
    case "centerleft":
      dx = minX
      dy = (minY + maxY) / 2
      break
    case "rightcenter":
    case "centerright":
      dx = maxX
      dy = (minY + maxY) / 2
      break
    case "pin1": {
      const pin1 = pads.find((p) => p.port_hints?.[0] === "1") || pads[0]
      dx = pin1.x
      dy = pin1.y
      break
    }
  }

  if (dx === 0 && dy === 0) return elements

  for (const el of elements as Array<any>) {
    if (typeof el.x === "number") el.x -= dx
    if (typeof el.y === "number") el.y -= dy

    if (el.center && typeof el.center.x === "number") {
      el.center.x -= dx
      el.center.y -= dy
    }

    for (const field of ["points", "outline", "route"] as const) {
      if (!Array.isArray(el[field])) continue
      for (const pt of el[field]) {
        pt.x -= dx
        pt.y -= dy
      }
    }

    if (
      (el.type === "pcb_silkscreen_text" ||
        el.type === "pcb_fabrication_note_text") &&
      el.anchor_position
    ) {
      el.anchor_position.x -= dx
      el.anchor_position.y -= dy
    }
  }

  return elements
}
