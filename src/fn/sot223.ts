import type {
  AnyCircuitElement,
  PcbCourtyardRect,
  PcbSilkscreenPath,
} from "circuit-json"
import { type SilkscreenRef, silkscreenRef } from "src/helpers/silkscreenRef"
import { z } from "zod"
import { rectpad } from "../helpers/rectpad"
import { extendSoicDef, soicWithoutParsing } from "./soic"
import { base_def } from "../helpers/zod/base_def"

export const sot223_def = base_def.extend({
  fn: z.string(),
  num_pins: z.number().default(4),
  w: z.string().default("8.50mm"),
  h: z.string().default("6.90mm"),
  pl: z.string().default("2mm"),
  pw: z.string().default("1.5mm"),
  p: z.string().default("2.30mm"),
  tabpl: z.string().optional(),
  tabpw: z.string().default("3.8mm"),
  taboffset: z.string().default("0mm"),
  string: z.string().optional(),
})

export const sot223 = (
  raw_params: z.input<typeof sot223_def>,
): { circuitJson: AnyCircuitElement[]; parameters: any } => {
  const match = raw_params.string?.match(/^sot223_(\d+)/)
  const numPins = match ? Number.parseInt(match[1]!, 10) : 4

  if (numPins === 8) {
    const parameters = sot223_8_def.parse({
      ...raw_params,
      num_pins: numPins,
    })
    return {
      circuitJson: sot223_8(parameters),
      parameters: parameters,
    }
  }

  const parameters = sot223_def.parse({
    ...raw_params,
    num_pins: numPins,
  })

  if (parameters.num_pins === 4) {
    return {
      circuitJson: sot223_4(parameters),
      parameters: parameters,
    }
  }
  if (parameters.num_pins === 5) {
    return {
      circuitJson: sot223_5(parameters),
      parameters: parameters,
    }
  }
  if (parameters.num_pins === 6) {
    return {
      circuitJson: sot223_6(parameters),
      parameters: parameters,
    }
  }
  throw new Error("Invalid number of pins")
}

export const get2CcwSot223Coords = (parameters: {
  num_pins: number
  pn: number
  w: number
  h: number
  pl: number
  p: number
  taboffset: number
}) => {
  const { pn, w, h, pl, p, taboffset } = parameters

  if (pn === 1) {
    return { x: -w / 2 + 1.1, y: p }
  }
  if (pn === 2) {
    return { x: -w / 2 + 1.1, y: 0 }
  }
  if (pn === 3) {
    return { x: -w / 2 + 1.1, y: -p }
  }

  return { x: w / 2 - 1.1 + taboffset, y: 0 }
}

export const sot223_4 = (parameters: z.infer<typeof sot223_def>) => {
  const pads: AnyCircuitElement[] = []
  let padOuterHalfWidth = 0
  let padOuterHalfHeight = 0
  const w = Number.parseFloat(parameters.w)
  const h = Number.parseFloat(parameters.h)
  const pl = Number.parseFloat(parameters.pl)
  const p = Number.parseFloat(parameters.p)
  const pw = Number.parseFloat(parameters.pw)
  const tabpl = Number.parseFloat(parameters.tabpl ?? parameters.pl)
  const tabpw = Number.parseFloat(parameters.tabpw)
  const taboffset = Number.parseFloat(parameters.taboffset)

  for (let i = 0; i < parameters.num_pins; i++) {
    const { x, y } = get2CcwSot223Coords({
      num_pins: parameters.num_pins,
      pn: i + 1,
      w,
      h,
      pl,
      p,
      taboffset,
    })

    const pinWidth = i === 3 ? tabpw : pw
    const pinLength = i === 3 ? tabpl : pl
    const cornerRadius = Math.min(pinLength, pinWidth) / 8

    padOuterHalfWidth = Math.max(padOuterHalfWidth, Math.abs(x) + pinLength / 2)
    padOuterHalfHeight = Math.max(
      padOuterHalfHeight,
      Math.abs(y) + pinWidth / 2,
    )
    pads.push(rectpad(i + 1, x, y, pinLength, pinWidth, cornerRadius))
  }

  const silkscreenRefText: SilkscreenRef = silkscreenRef(0, 0, 0.3)

  const width = w / 2 - 2.4
  const height = h / 2
  const silkscreenPath1: PcbSilkscreenPath = {
    layer: "top",
    pcb_component_id: "",
    pcb_silkscreen_path_id: "silkscreen_path_1",
    route: [
      { x: -width, y: height },
      { x: width, y: height },
      { x: width, y: height / 2 + 0.5 },
    ],
    type: "pcb_silkscreen_path",
    stroke_width: 0.1,
  }
  const silkscreenPath2: PcbSilkscreenPath = {
    layer: "top",
    pcb_component_id: "",
    pcb_silkscreen_path_id: "silkscreen_path_2",
    route: [
      { x: -width, y: -height },
      { x: width, y: -height },
      { x: width, y: -height / 2 - 0.5 },
    ],
    type: "pcb_silkscreen_path",
    stroke_width: 0.1,
  }

  const bodyHalfWidth = w / 2
  const bodyHalfHeight = h / 2
  const courtyardHalfWidth = Math.max(
    padOuterHalfWidth + 0.25,
    bodyHalfWidth + 0.15,
  )
  const courtyardHalfHeight = Math.max(
    padOuterHalfHeight + 0.25,
    bodyHalfHeight + 0.15,
  )
  const courtyard: PcbCourtyardRect = {
    type: "pcb_courtyard_rect",
    pcb_courtyard_rect_id: "",
    pcb_component_id: "",
    center: { x: 0, y: 0 },
    width: 2 * courtyardHalfWidth,
    height: 2 * courtyardHalfHeight,
    layer: "top",
  }

  return [
    ...pads,
    silkscreenPath1,
    silkscreenPath2,
    silkscreenRefText as AnyCircuitElement,
    courtyard,
  ]
}

// SOT-223-8 (e.g. Diodes ZXSBMR16PT8): 1.53mm lead pitch, pads 2.8mm x
// 0.95mm centered 3.4mm from the package center (KiCad SOT-223-8)
export const sot223_8_def = extendSoicDef({
  p: "1.53mm",
  w: "4mm",
  pl: "2.8mm",
  pw: "0.95mm",
  legsoutside: true,
})

const SOT223_8_BODY_LENGTH = 6.7

const sot223_8 = (
  parameters: z.infer<typeof sot223_8_def>,
): AnyCircuitElement[] => {
  const elements = soicWithoutParsing(parameters).filter(
    (element) => element.type !== "pcb_courtyard_outline",
  )
  const padExtentX =
    parameters.w / 2 + (parameters.legsoutside ? parameters.pl : 0)
  const padExtentY =
    ((parameters.num_pins / 2 - 1) * parameters.p + parameters.pw) / 2
  const courtyard: PcbCourtyardRect = {
    type: "pcb_courtyard_rect",
    pcb_courtyard_rect_id: "",
    pcb_component_id: "",
    center: { x: 0, y: 0 },
    width: 2 * (padExtentX + 0.25),
    height: 2 * (Math.max(padExtentY, SOT223_8_BODY_LENGTH / 2) + 0.25),
    layer: "top",
  }
  return [...elements, courtyard as AnyCircuitElement]
}

export const get2CcwSot2235Coords = (parameters: {
  h: number
  p: number
  pn: number
  w: number
}) => {
  const { p, h, pn, w } = parameters
  if (pn === 1) {
    return { x: -w / 2 + 1.2, y: p / 2 + p }
  }
  if (pn === 2) {
    return { x: -w / 2 + 1.2, y: p / 2 }
  }
  if (pn === 3) {
    return { x: -w / 2 + 1.2, y: -p / 2 }
  }
  if (pn === 4) {
    return { x: -w / 2 + 1.2, y: -p / 2 - p }
  }
  if (pn === 5) {
    return { x: w / 2 - 1, y: 0 }
  }
  throw new Error("Invalid pin number")
}

export const sot223_5 = (parameters: z.infer<typeof sot223_def>) => {
  const pads: AnyCircuitElement[] = []
  let padOuterHalfWidth = 0
  let padOuterHalfHeight = 0
  const w = Number.parseFloat(parameters.w)
  const h = Number.parseFloat(parameters.h)
  for (let i = 1; i <= parameters.num_pins; i++) {
    const { x, y } = get2CcwSot2235Coords({
      h,
      p: 1.5,
      pn: i,
      w,
    })

    let pinWidth = Number.parseFloat(parameters.pw)
    let pinLength = Number.parseFloat(parameters.pl)

    if (i === 5) {
      pinWidth = 3.4
      pinLength = 1.8
    } else {
      pinWidth = 1
      pinLength = 2.2
    }
    const cornerRadius = Math.min(pinLength, pinWidth) / 8

    padOuterHalfWidth = Math.max(padOuterHalfWidth, Math.abs(x) + pinLength / 2)
    padOuterHalfHeight = Math.max(
      padOuterHalfHeight,
      Math.abs(y) + pinWidth / 2,
    )
    pads.push(rectpad(i, x, y, pinLength, pinWidth, cornerRadius))
  }

  const width = w / 2 - 2.4
  const height = h / 2
  const silkscreenPath1: PcbSilkscreenPath = {
    layer: "top",
    pcb_component_id: "",
    pcb_silkscreen_path_id: "silkscreen_path_1",
    route: [
      { x: -width, y: height },
      { x: width, y: height },
      { x: width, y: height / 2 + 0.5 },
    ],
    type: "pcb_silkscreen_path",
    stroke_width: 0.1,
  }
  const silkscreenPath2: PcbSilkscreenPath = {
    layer: "top",
    pcb_component_id: "",
    pcb_silkscreen_path_id: "silkscreen_path_2",
    route: [
      { x: -width, y: -height },
      { x: width, y: -height },
      { x: width, y: -height / 2 - 0.5 },
    ],
    type: "pcb_silkscreen_path",
    stroke_width: 0.1,
  }

  const silkscreenRefText: SilkscreenRef = silkscreenRef(0, 0, 0.3)

  const bodyHalfWidth = w / 2
  const bodyHalfHeight = h / 2
  const courtyardHalfWidth = Math.max(
    padOuterHalfWidth + 0.25,
    bodyHalfWidth + 0.15,
  )
  const courtyardHalfHeight = Math.max(
    padOuterHalfHeight + 0.25,
    bodyHalfHeight + 0.15,
  )
  const courtyard: PcbCourtyardRect = {
    type: "pcb_courtyard_rect",
    pcb_courtyard_rect_id: "",
    pcb_component_id: "",
    center: { x: 0, y: 0 },
    width: 2 * courtyardHalfWidth,
    height: 2 * courtyardHalfHeight,
    layer: "top",
  }

  return [
    ...pads,
    silkscreenPath1,
    silkscreenPath2,
    silkscreenRefText,
    courtyard,
  ]
}

export const get2CcwSot2236Coords = (parameters: {
  h: number
  p: number
  pn: number
  w: number
}) => {
  const { p, h, pn, w } = parameters
  if (pn === 1) {
    return { x: -w / 2 + 1.2, y: 2 * p }
  }
  if (pn === 2) {
    return { x: -w / 2 + 1.2, y: p }
  }
  if (pn === 3) {
    return { x: -w / 2 + 1.2, y: 0 }
  }
  if (pn === 4) {
    return { x: -w / 2 + 1.2, y: -p }
  }
  if (pn === 5) {
    return { x: -w / 2 + 1.2, y: -2 * p }
  }
  if (pn === 6) {
    return { x: w / 2 - 1.175, y: 0 }
  }
  throw new Error("Invalid pin number")
}

export const sot223_6 = (parameters: z.infer<typeof sot223_def>) => {
  const pads: AnyCircuitElement[] = []
  let padOuterHalfWidth = 0
  let padOuterHalfHeight = 0
  const h = Number.parseFloat(parameters.h)
  const w = 8.7
  for (let i = 1; i <= parameters.num_pins; i++) {
    const { x, y } = get2CcwSot2236Coords({
      h,
      p: 1.27,
      pn: i,
      w,
    })

    let pinWidth = Number.parseFloat(parameters.pw)
    let pinLength = Number.parseFloat(parameters.pl)

    if (i === 6) {
      pinWidth = 3.4
      pinLength = 2.15
    } else {
      pinWidth = 0.6
      pinLength = 2.2
    }
    const cornerRadius = Math.min(pinLength, pinWidth) / 8

    padOuterHalfWidth = Math.max(padOuterHalfWidth, Math.abs(x) + pinLength / 2)
    padOuterHalfHeight = Math.max(
      padOuterHalfHeight,
      Math.abs(y) + pinWidth / 2,
    )
    pads.push(rectpad(i, x, y, pinLength, pinWidth, cornerRadius))
  }

  const width = Number.parseFloat(parameters.w) / 2 - 2.4
  const height = h / 2
  const silkscreenPath1: PcbSilkscreenPath = {
    layer: "top",
    pcb_component_id: "",
    pcb_silkscreen_path_id: "silkscreen_path_1",
    route: [
      { x: -width, y: height },
      { x: width, y: height },
      { x: width, y: height / 2 + 0.5 },
    ],
    type: "pcb_silkscreen_path",
    stroke_width: 0.1,
  }
  const silkscreenPath2: PcbSilkscreenPath = {
    layer: "top",
    pcb_component_id: "",
    pcb_silkscreen_path_id: "silkscreen_path_2",
    route: [
      { x: -width, y: -height },
      { x: width, y: -height },
      { x: width, y: -height / 2 - 0.5 },
    ],
    type: "pcb_silkscreen_path",
    stroke_width: 0.1,
  }

  const silkscreenRefText: SilkscreenRef = silkscreenRef(0, 0, 0.3)

  const bodyHalfWidth = Number.parseFloat(parameters.w) / 2
  const bodyHalfHeight = h / 2
  const courtyardHalfWidth = Math.max(
    padOuterHalfWidth + 0.25,
    bodyHalfWidth + 0.15,
  )
  const courtyardHalfHeight = Math.max(
    padOuterHalfHeight + 0.25,
    bodyHalfHeight + 0.15,
  )
  const courtyard: PcbCourtyardRect = {
    type: "pcb_courtyard_rect",
    pcb_courtyard_rect_id: "",
    pcb_component_id: "",
    center: { x: 0, y: 0 },
    width: 2 * courtyardHalfWidth,
    height: 2 * courtyardHalfHeight,
    layer: "top",
  }

  return [
    ...pads,
    silkscreenPath1,
    silkscreenPath2,
    silkscreenRefText,
    courtyard,
  ]
}
