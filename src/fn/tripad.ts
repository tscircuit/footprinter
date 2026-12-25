import {
  type AnyCircuitElement,
  type PcbCourtyardRect,
  length,
} from "circuit-json"
import { z } from "zod"
import { rectpad } from "../helpers/rectpad"
import { silkscreenRef } from "../helpers/silkscreenRef"
import { silkscreenpath } from "../helpers/silkscreenpath"
import { base_def } from "../helpers/zod/base_def"

const positiveLength = (name: string) =>
  length.refine((value) => value > 0, {
    message: `'${name}' must be positive`,
  })

export const tripad_def = base_def
  .extend({
    fn: z.literal("tripad"),
    w: positiveLength("w")
      .default("4mm")
      .describe("overall copper span width across left and right pads"),
    h: positiveLength("h").default("3mm").describe("package body height"),
    p: positiveLength("p")
      .default("1.9mm")
      .describe("vertical center-to-center pitch between left pads (1 and 3)"),
    pw: positiveLength("pw")
      .default("1mm")
      .describe("left signal pad width along X"),
    ph: positiveLength("ph")
      .default("0.8mm")
      .describe("left signal pad height along Y"),
    lw: positiveLength("lw")
      .default("1.5mm")
      .describe("right large pad width along X"),
    lh: positiveLength("lh")
      .default("2mm")
      .describe("right large pad height along Y"),
    cyw: positiveLength("cyw").optional().describe("courtyard width"),
    cyh: positiveLength("cyh").optional().describe("courtyard height"),
  })
  .superRefine((parameters, ctx) => {
    if (parameters.p <= parameters.ph) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "pitch 'p' must exceed left pad height 'ph'",
        path: ["p"],
      })
    }
    if (parameters.w <= parameters.pw + parameters.lw) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "width 'w' must exceed combined pad widths 'pw + lw'",
        path: ["w"],
      })
    }
  })

export type TripadDef = z.input<typeof tripad_def>

export const tripad = (
  rawParams: TripadDef,
): { circuitJson: AnyCircuitElement[]; parameters: any } => {
  const parameters = tripad_def.parse(rawParams)
  const { w, h, p, pw, ph, lw, lh, cyw, cyh } = parameters

  const leftPadX = -w / 2 + pw / 2
  const rightPadX = w / 2 - lw / 2
  const leftPadHalfY = p / 2

  const pads: AnyCircuitElement[] = [
    rectpad(1, leftPadX, leftPadHalfY, pw, ph),
    rectpad(3, leftPadX, -leftPadHalfY, pw, ph),
    rectpad(2, rightPadX, 0, lw, lh),
  ]

  const copperHalfWidth = w / 2
  const copperHalfHeight = Math.max(leftPadHalfY + ph / 2, lh / 2)
  const silkscreenHalfHeight = Math.max(copperHalfHeight, h / 2) + 0.2
  const silkscreenHalfWidth = copperHalfWidth

  const silkscreen = [
    silkscreenpath([
      { x: -silkscreenHalfWidth, y: silkscreenHalfHeight },
      { x: silkscreenHalfWidth, y: silkscreenHalfHeight },
    ]),
    silkscreenpath([
      { x: -silkscreenHalfWidth, y: -silkscreenHalfHeight },
      { x: silkscreenHalfWidth, y: -silkscreenHalfHeight },
    ]),
    // Pin 1 marker above the top-left signal pad.
    silkscreenpath([
      { x: leftPadX - 0.25, y: silkscreenHalfHeight + 0.15 },
      { x: leftPadX, y: silkscreenHalfHeight + 0.4 },
      { x: leftPadX + 0.25, y: silkscreenHalfHeight + 0.15 },
    ]),
  ]

  const courtyardWidth = cyw ?? silkscreenHalfWidth * 2 + 0.5
  const courtyardHeight = cyh ?? Math.max(copperHalfHeight, h / 2) * 2 + 0.5
  const courtyard: PcbCourtyardRect = {
    type: "pcb_courtyard_rect",
    pcb_courtyard_rect_id: "",
    pcb_component_id: "",
    center: { x: 0, y: 0 },
    width: courtyardWidth,
    height: courtyardHeight,
    layer: "top",
  }

  const refY = Math.max(silkscreenHalfHeight + 0.55, courtyardHeight / 2 + 0.4)

  return {
    circuitJson: [
      ...pads,
      ...silkscreen,
      silkscreenRef(0, refY, 0.4),
      courtyard,
    ],
    parameters,
  }
}
