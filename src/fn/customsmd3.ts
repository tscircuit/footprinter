import {
  type AnyCircuitElement,
  type PcbCourtyardRect,
  type PcbSmtPad,
  length,
} from "circuit-json"
import { z } from "zod"
import { circlepad } from "../helpers/circlepad"
import { rectpad } from "../helpers/rectpad"
import { silkscreenRef } from "../helpers/silkscreenRef"
import { base_def } from "../helpers/zod/base_def"

type Axis = "horz" | "vert"
type PinNumber = 1 | 2 | 3

export interface DistanceConstraint {
  axis: Axis
  pinA: PinNumber
  pinB: PinNumber
  distance: number
}

const normalizeAxis = (raw: unknown): Axis => {
  const s = String(raw).trim().toLowerCase()
  if (s === "vert" || s === "v" || s === "y" || s === "vertical") return "vert"
  if (s === "horz" || s === "h" || s === "x" || s === "horizontal") {
    return "horz"
  }
  throw new Error(
    `Invalid distance axis "${String(raw)}": expected "vert" or "horz"`,
  )
}

const normalizePin = (raw: unknown): PinNumber => {
  const n = Number(String(raw).trim())
  if (n !== 1 && n !== 2 && n !== 3) {
    throw new Error(`Invalid pin number "${String(raw)}": expected 1, 2, or 3`)
  }
  return n
}

const parseSingleConstraint = (
  raw: unknown,
  defaultDistanceMm: number,
): DistanceConstraint => {
  let parts: unknown[]
  if (typeof raw === "string") {
    const trimmed = raw.trim()
    const inner =
      trimmed.startsWith("(") && trimmed.endsWith(")")
        ? trimmed.slice(1, -1)
        : trimmed
    parts = inner.split(",").map((p) => p.trim())
  } else if (Array.isArray(raw)) {
    parts = raw
  } else {
    throw new Error(`Invalid distance constraint: ${String(raw)}`)
  }

  if (parts.length < 3 || parts.length > 4) {
    throw new Error(
      `Distance constraint expects (axis, pinA, pinB[, distance]), got ${parts.length} arguments`,
    )
  }

  const axis = normalizeAxis(parts[0])
  const pinA = normalizePin(parts[1])
  const pinB = normalizePin(parts[2])
  if (pinA === pinB) {
    throw new Error(`Distance constraint pins must differ, got ${pinA}`)
  }

  const distVal =
    parts.length === 4 && parts[3] !== "" && parts[3] !== undefined
      ? length.parse(parts[3])
      : defaultDistanceMm

  if (!Number.isFinite(distVal) || distVal < 0) {
    throw new Error(
      `Distance constraint must be a non-negative finite length, got ${String(parts[3])}`,
    )
  }

  return { axis, pinA, pinB, distance: distVal }
}

const distanceConstraintListSchema = (defaultDistanceMm: number) =>
  z
    .union([
      z.string(),
      z.array(z.union([z.string(), z.number(), z.array(z.any())])),
    ])
    .optional()
    .transform((val): DistanceConstraint[] => {
      if (val === undefined) return []
      if (typeof val === "string") {
        return [parseSingleConstraint(val, defaultDistanceMm)]
      }
      if (val.length === 0) return []
      // Single tuple like ["vert", 1, 2, "2mm"]
      const first = val[0]
      if (
        typeof first === "string" &&
        !first.trim().startsWith("(") &&
        !first.includes(",")
      ) {
        return [parseSingleConstraint(val, defaultDistanceMm)]
      }
      return val.map((item) => parseSingleConstraint(item, defaultDistanceMm))
    })

const pinIndexSchema = z.coerce.number().int().min(1).max(3).optional()

export const customsmd3_def = base_def.extend({
  fn: z.literal("customsmd3"),
  sym: z.boolean().optional(),
  eqsz: z.boolean().optional(),
  w: length.optional(),
  h: length.optional(),
  r: length.optional(),
  leftmost: pinIndexSchema,
  rightmost: pinIndexSchema,
  topmost: pinIndexSchema,
  bottommost: pinIndexSchema,
  center2centerdist: distanceConstraintListSchema(2),
  edge2edgedist: distanceConstraintListSchema(1),
})

export type CustomSmd3Def = z.input<typeof customsmd3_def>

const findPairDist = (
  constraints: DistanceConstraint[],
  axis: Axis,
  a: PinNumber,
  b: PinNumber,
): number | undefined => {
  for (let i = constraints.length - 1; i >= 0; i--) {
    const c = constraints[i]!
    if (
      c.axis === axis &&
      ((c.pinA === a && c.pinB === b) || (c.pinA === b && c.pinB === a))
    ) {
      return c.distance
    }
  }
  return undefined
}

const otherTwoPins = (pin: PinNumber): [PinNumber, PinNumber] => {
  const rest = ([1, 2, 3] as PinNumber[]).filter((p) => p !== pin)
  return [rest[0]!, rest[1]!]
}

export const customsmd3 = (
  rawParams: CustomSmd3Def,
): { circuitJson: AnyCircuitElement[]; parameters: any } => {
  const parameters = customsmd3_def.parse(rawParams)
  const {
    sym,
    w,
    h,
    r,
    leftmost,
    rightmost,
    topmost,
    bottommost,
    center2centerdist,
    edge2edgedist,
  } = parameters

  const isCircular = r !== undefined
  const padWidth = isCircular ? r * 2 : (w ?? 1)
  const padHeight = isCircular ? r * 2 : (h ?? 1)

  // Normalize all constraints into center-to-center distances
  const allConstraints: DistanceConstraint[] = [
    ...center2centerdist,
    ...edge2edgedist.map((c) => ({
      ...c,
      distance: c.distance + (c.axis === "horz" ? padWidth : padHeight),
    })),
  ]

  const defaultPairSpanX = Math.max(2, padWidth * 2)
  const defaultPairSpanY = Math.max(2, padHeight * 2)

  // Determine layout orientation: vertical apex (top/bottom) vs horizontal apex (left/right)
  const hasVertApex = topmost !== undefined || bottommost !== undefined
  const hasHorzApex =
    !hasVertApex && (leftmost !== undefined || rightmost !== undefined)

  const coords: Record<PinNumber, { x: number; y: number }> = {
    1: { x: 0, y: 0 },
    2: { x: 0, y: 0 },
    3: { x: 0, y: 0 },
  }

  if (hasHorzApex) {
    const isLeftApex = leftmost !== undefined
    const apexPin = (leftmost ?? rightmost)! as PinNumber
    const [rawA, rawB] = otherTwoPins(apexPin)
    // Order the two opposite-side pins vertically (top, bottom)
    const topPin = rawA
    const botPin = rawB

    const apexToTopX = findPairDist(allConstraints, "horz", apexPin, topPin)
    const apexToBotX = findPairDist(allConstraints, "horz", apexPin, botPin)
    const dx = apexToTopX ?? apexToBotX ?? defaultPairSpanX

    const pairY = findPairDist(allConstraints, "vert", topPin, botPin)
    const apexToTopY = findPairDist(allConstraints, "vert", apexPin, topPin)
    const apexToBotY = findPairDist(allConstraints, "vert", apexPin, botPin)

    const apexX = isLeftApex ? -dx / 2 : dx / 2
    const pairX = isLeftApex ? dx / 2 : -dx / 2

    if (
      !sym &&
      apexToTopY !== undefined &&
      apexToBotY !== undefined &&
      apexToTopY !== apexToBotY
    ) {
      coords[apexPin] = { x: apexX, y: 0 }
      coords[topPin] = { x: pairX, y: apexToTopY }
      coords[botPin] = { x: pairX, y: -apexToBotY }
    } else {
      const dy =
        pairY ??
        (apexToTopY !== undefined
          ? apexToTopY * 2
          : apexToBotY !== undefined
            ? apexToBotY * 2
            : defaultPairSpanY)
      coords[apexPin] = { x: apexX, y: 0 }
      coords[topPin] = { x: pairX, y: dy / 2 }
      coords[botPin] = { x: pairX, y: -dy / 2 }
    }
  } else {
    // Vertical apex: default pin 3 on top if no extremum specified
    const isBottomApex = bottommost !== undefined && topmost === undefined
    const apexPin = (topmost ?? bottommost ?? 3) as PinNumber
    const [rawA, rawB] = otherTwoPins(apexPin)

    let leftPin: PinNumber = rawA
    let rightPin: PinNumber = rawB
    if (leftmost === rawB || rightmost === rawA) {
      leftPin = rawB
      rightPin = rawA
    }

    const apexToLeftY = findPairDist(allConstraints, "vert", apexPin, leftPin)
    const apexToRightY = findPairDist(allConstraints, "vert", apexPin, rightPin)
    const dy = apexToLeftY ?? apexToRightY ?? defaultPairSpanY

    const pairX = findPairDist(allConstraints, "horz", leftPin, rightPin)
    const apexToLeftX = findPairDist(allConstraints, "horz", apexPin, leftPin)
    const apexToRightX = findPairDist(allConstraints, "horz", apexPin, rightPin)

    const apexY = isBottomApex ? -dy / 2 : dy / 2
    const pairY = isBottomApex ? dy / 2 : -dy / 2

    if (
      !sym &&
      apexToLeftX !== undefined &&
      apexToRightX !== undefined &&
      apexToLeftX !== apexToRightX
    ) {
      coords[apexPin] = { x: 0, y: apexY }
      coords[leftPin] = { x: -apexToLeftX, y: pairY }
      coords[rightPin] = { x: apexToRightX, y: pairY }
    } else {
      const dx =
        pairX ??
        (apexToLeftX !== undefined
          ? apexToLeftX * 2
          : apexToRightX !== undefined
            ? apexToRightX * 2
            : defaultPairSpanX)
      coords[apexPin] = { x: 0, y: apexY }
      coords[leftPin] = { x: -dx / 2, y: pairY }
      coords[rightPin] = { x: dx / 2, y: pairY }
    }
  }

  // Center bounding box around (0, 0)
  const xs = ([1, 2, 3] as PinNumber[]).map((p) => coords[p].x)
  const ys = ([1, 2, 3] as PinNumber[]).map((p) => coords[p].y)
  const minX = Math.min(...xs) - padWidth / 2
  const maxX = Math.max(...xs) + padWidth / 2
  const minY = Math.min(...ys) - padHeight / 2
  const maxY = Math.max(...ys) + padHeight / 2
  const centerX = (minX + maxX) / 2
  const centerY = (minY + maxY) / 2

  const pads: PcbSmtPad[] = ([1, 2, 3] as PinNumber[]).map((pin) => {
    const x = coords[pin].x - centerX
    const y = coords[pin].y - centerY
    return isCircular
      ? circlepad(pin, { x, y, radius: r })
      : rectpad(pin, x, y, padWidth, padHeight)
  })

  const totalWidth = maxX - minX
  const totalHeight = maxY - minY
  const courtyard: PcbCourtyardRect = {
    type: "pcb_courtyard_rect",
    pcb_courtyard_rect_id: "",
    pcb_component_id: "",
    center: { x: 0, y: 0 },
    width: totalWidth + 0.5,
    height: totalHeight + 0.5,
    layer: "top",
  }

  return {
    circuitJson: [
      ...pads,
      silkscreenRef(0, totalHeight / 2 + 0.8, 0.4),
      courtyard,
    ],
    parameters,
  }
}
