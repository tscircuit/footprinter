import type { AnyCircuitElement, PcbSmtPad } from "circuit-json"
import type { Pin1Location } from "./zod/pin1-location"

type RightAngleRotation = 0 | 90 | 180 | 270
type Point = { x: number; y: number }
type Bounds = { minX: number; maxX: number; minY: number; maxY: number }

const RIGHT_ANGLE_ROTATIONS: RightAngleRotation[] = [0, 90, 180, 270]

const rotatePoint = (point: Point, rotation: RightAngleRotation): Point => {
  switch (rotation) {
    case 90:
      return { x: -point.y, y: point.x }
    case 180:
      return { x: -point.x, y: -point.y }
    case 270:
      return { x: point.y, y: -point.x }
    default:
      return { x: point.x, y: point.y }
  }
}

/**
 * Rotating every pad center just to measure the rotated bounding box is
 * O(pads) per candidate rotation. The rotated bounds follow directly from the
 * unrotated bounds (negation and swapping are exact for right angles), so the
 * candidate check runs in O(1) on the already computed bounds.
 */
const rotateBounds = (bounds: Bounds, rotation: RightAngleRotation): Bounds => {
  const { minX, maxX, minY, maxY } = bounds
  switch (rotation) {
    case 90:
      return { minX: -maxY, maxX: -minY, minY: minX, maxY: maxX }
    case 180:
      return { minX: -maxX, maxX: -minX, minY: -maxY, maxY: -minY }
    case 270:
      return { minX: minY, maxX: maxY, minY: -maxX, maxY: -minX }
    default:
      return bounds
  }
}

const getPadCenter = (pad: any): Point | null => {
  if (typeof pad.x === "number" && typeof pad.y === "number") {
    return { x: pad.x, y: pad.y }
  }

  if (Array.isArray(pad.points) && pad.points.length > 0) {
    let minX = Number.POSITIVE_INFINITY
    let maxX = Number.NEGATIVE_INFINITY
    let minY = Number.POSITIVE_INFINITY
    let maxY = Number.NEGATIVE_INFINITY
    for (const point of pad.points) {
      if (point.x < minX) minX = point.x
      if (point.x > maxX) maxX = point.x
      if (point.y < minY) minY = point.y
      if (point.y > maxY) maxY = point.y
    }
    return {
      x: (minX + maxX) / 2,
      y: (minY + maxY) / 2,
    }
  }

  return null
}

const isPin1 = (pad: any) =>
  pad.port_hints?.some((hint: unknown) => /^(?:pin)?1$/i.test(String(hint)))

const pinMatchesLocation = (
  bounds: Bounds,
  pin1Center: Point,
  [side, alignment]: Pin1Location,
) => {
  const { minX, maxX, minY, maxY } = bounds
  const centerX = (minX + maxX) / 2
  const centerY = (minY + maxY) / 2
  const spanX = maxX - minX
  const spanY = maxY - minY
  const tolerance = Math.max(spanX, spanY, 1) * 1e-6

  const onRequestedSide =
    (side === "leftside" && Math.abs(pin1Center.x - minX) <= tolerance) ||
    (side === "rightside" && Math.abs(pin1Center.x - maxX) <= tolerance) ||
    (side === "topside" && Math.abs(pin1Center.y - maxY) <= tolerance) ||
    (side === "bottomside" && Math.abs(pin1Center.y - minY) <= tolerance)

  const atRequestedAlignment =
    (alignment === "left" &&
      (spanX <= tolerance || pin1Center.x < centerX - tolerance)) ||
    (alignment === "right" &&
      (spanX <= tolerance || pin1Center.x > centerX + tolerance)) ||
    (alignment === "top" &&
      (spanY <= tolerance || pin1Center.y > centerY + tolerance)) ||
    (alignment === "bottom" &&
      (spanY <= tolerance || pin1Center.y < centerY - tolerance))

  return onRequestedSide && atRequestedAlignment
}

const rotatePointField = (value: unknown, rotation: RightAngleRotation) => {
  if (
    !value ||
    typeof value !== "object" ||
    typeof (value as Point).x !== "number" ||
    typeof (value as Point).y !== "number"
  ) {
    return
  }

  const rotated = rotatePoint(value as Point, rotation)
  ;(value as Point).x = rotated.x
  ;(value as Point).y = rotated.y
}

const normalizeRotation = (rotation: number) => ((rotation % 360) + 360) % 360

const rotateSmtPad = (
  pad: PcbSmtPad,
  rotation: RightAngleRotation,
): PcbSmtPad => {
  switch (pad.shape) {
    case "rect":
      return {
        ...pad,
        shape: "rotated_rect",
        ccw_rotation: normalizeRotation(rotation),
      }
    case "pill":
      return {
        ...pad,
        shape: "rotated_pill",
        ccw_rotation: normalizeRotation(rotation),
      }
    case "rotated_rect":
    case "rotated_pill":
      return {
        ...pad,
        ccw_rotation: normalizeRotation(pad.ccw_rotation + rotation),
      }
    default:
      return pad
  }
}

/**
 * Clone JSON-like element data the way `structuredClone` does, but without its
 * large per-call overhead. Reference cycles and repeated references inside an
 * element are preserved through the `seen` map, so shared points keep sharing
 * the same rotated copy (e.g. a route that repeats a point object).
 */
const cloneValue = (value: any, seen: Map<any, any>): any => {
  if (value === null || typeof value !== "object") return value
  const existing = seen.get(value)
  if (existing !== undefined) return existing
  if (Array.isArray(value)) {
    const clone = new Array(value.length)
    seen.set(value, clone)
    for (let i = 0; i < value.length; i++) {
      clone[i] = cloneValue(value[i], seen)
    }
    return clone
  }
  const clone: any = {}
  seen.set(value, clone)
  for (const key in value) {
    clone[key] = cloneValue(value[key], seen)
  }
  return clone
}

/**
 * Clone a single footprint element. Elements whose only nested field is the
 * string array `port_hints` (pads, holes, ...) are copied directly; elements
 * with nested geometry fall back to the generic graph-preserving clone.
 */
const cloneElement = (element: any): any => {
  let hasNestedGeometry = false
  for (const key in element) {
    const value = element[key]
    if (value === null || typeof value !== "object") continue
    if (key === "port_hints" && Array.isArray(value)) continue
    hasNestedGeometry = true
    break
  }
  if (!hasNestedGeometry) {
    const clone = { ...element }
    if (Array.isArray(element.port_hints)) {
      clone.port_hints = element.port_hints.slice()
    }
    return clone
  }
  return cloneValue(element, new Map())
}

const rotateElements = (
  elements: AnyCircuitElement[],
  rotation: RightAngleRotation,
) => {
  if (rotation === 0) return elements

  return elements.map((sourceElement) => {
    const element = cloneElement(sourceElement)
    if (typeof element.x === "number" && typeof element.y === "number") {
      const rotated = rotatePoint(element, rotation)
      element.x = rotated.x
      element.y = rotated.y
    }

    rotatePointField(element.center, rotation)
    rotatePointField(element.anchor_position, rotation)

    for (const field of ["route", "outline", "points"] as const) {
      if (!Array.isArray(element[field])) continue
      for (const point of element[field]) {
        rotatePointField(point, rotation)
      }
    }

    if (element.type === "pcb_smtpad")
      return rotateSmtPad(element as PcbSmtPad, rotation)

    if (
      element.type === "pcb_plated_hole" ||
      element.type === "pcb_silkscreen_text" ||
      element.type === "pcb_fabrication_note_text"
    ) {
      element.ccw_rotation = normalizeRotation(
        Number(element.ccw_rotation ?? 0) + rotation,
      )
    }

    if (
      (rotation === 90 || rotation === 270) &&
      (element.type === "pcb_courtyard_rect" ||
        element.type === "pcb_silkscreen_rect" ||
        element.type === "pcb_fabrication_note_rect" ||
        (element.type === "pcb_cutout" && element.shape === "rect"))
    ) {
      ;[element.width, element.height] = [element.height, element.width]
    }
    return element
  })
}

export const applyPin1Location = (
  elements: AnyCircuitElement[],
  pin1Location: Pin1Location | undefined,
): AnyCircuitElement[] => {
  if (!pin1Location) return elements

  let pin1: any = undefined
  let padCount = 0
  const bounds: Bounds = {
    minX: Number.POSITIVE_INFINITY,
    maxX: Number.NEGATIVE_INFINITY,
    minY: Number.POSITIVE_INFINITY,
    maxY: Number.NEGATIVE_INFINITY,
  }

  for (const element of elements as any[]) {
    if (element.type !== "pcb_smtpad" && element.type !== "pcb_plated_hole") {
      continue
    }
    const center = getPadCenter(element)
    if (center === null) continue
    padCount++
    if (center.x < bounds.minX) bounds.minX = center.x
    if (center.x > bounds.maxX) bounds.maxX = center.x
    if (center.y < bounds.minY) bounds.minY = center.y
    if (center.y > bounds.maxY) bounds.maxY = center.y
    if (pin1 === undefined && isPin1(element)) {
      pin1 = element
    }
  }

  const pin1Center = pin1 ? getPadCenter(pin1) : null

  if (!pin1 || !pin1Center || padCount === 0) {
    throw new Error(
      `pin1location(${pin1Location.join(",")}) requires a footprint with a pad whose port_hints contain "1" or "pin1"`,
    )
  }

  const rotation = RIGHT_ANGLE_ROTATIONS.find((candidateRotation) => {
    const rotatedBounds = rotateBounds(bounds, candidateRotation)
    const rotatedPin1 = rotatePoint(pin1Center, candidateRotation)
    return pinMatchesLocation(rotatedBounds, rotatedPin1, pin1Location)
  })

  if (rotation === undefined) {
    throw new Error(
      `pin1location(${pin1Location.join(",")}) cannot be reached with a rotation; the requested location may be the mirrored orientation of this footprint`,
    )
  }

  return rotateElements(elements, rotation)
}
