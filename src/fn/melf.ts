import type {
  AnyCircuitElement,
  PcbCourtyardRect,
  PcbSilkscreenPath,
} from "circuit-json"
import { z } from "zod"
import { rectpad } from "../helpers/rectpad"
import { silkscreenRef, type SilkscreenRef } from "src/helpers/silkscreenRef"
import { length } from "circuit-json"
import { base_def } from "../helpers/zod/base_def"
import { createFabricationNoteDiodeFromCopperPads } from "../helpers/create-fabrication-note-diode"
import { expandCourtyardRectToPads } from "../helpers/expand-courtyard-rect-to-pads"

export const melf_def = base_def.extend({
  fn: z.string(),
  num_pins: z.literal(2).default(2),
  w: z.string().default("7.0mm"),
  h: z.string().default("3.35mm"),
  pl: z.string().default("1.50mm"),
  pw: z.string().default("2.70mm"),
  p: z.string().default("4.8mm"),
})

export const melf = (
  raw_params: z.input<typeof melf_def>,
): { circuitJson: AnyCircuitElement[]; parameters: any } => {
  const parameters = melf_def.parse(raw_params)

  // Define silkscreen reference text
  const silkscreenRefText: SilkscreenRef = silkscreenRef(
    0,
    length.parse(parameters.h),
    0.3,
  )

  const silkscreenLine: PcbSilkscreenPath = {
    type: "pcb_silkscreen_path",
    layer: "top",
    pcb_component_id: "",
    route: [
      {
        x: length.parse(parameters.p) / 2,
        y: length.parse(parameters.h) / 2,
      },
      {
        x: -length.parse(parameters.w) / 2,
        y: length.parse(parameters.h) / 2,
      },
      {
        x: -length.parse(parameters.w) / 2,
        y: -length.parse(parameters.h) / 2,
      },
      {
        x: length.parse(parameters.p) / 2,
        y: -length.parse(parameters.h) / 2,
      },
    ],
    stroke_width: 0.1,
    pcb_silkscreen_path_id: "",
  }

  const courtyardWidthMm = 6.8
  const courtyardHeightMm = 3.2
  const courtyard: PcbCourtyardRect = {
    type: "pcb_courtyard_rect",
    pcb_courtyard_rect_id: "",
    pcb_component_id: "",
    center: { x: 0, y: 0 },
    width: courtyardWidthMm,
    height: courtyardHeightMm,
    layer: "top",
  }

  const pads = melfWithoutParsing(parameters)
  return {
    circuitJson: pads.concat(
      ...createFabricationNoteDiodeFromCopperPads(parameters),
      silkscreenLine as AnyCircuitElement,
      silkscreenRefText as AnyCircuitElement,
      expandCourtyardRectToPads(courtyard, pads) as AnyCircuitElement,
    ),
    parameters,
  }
}

export const getMelfCoords = (parameters: {
  pn: number
  p: number
}) => {
  const { pn, p } = parameters

  if (pn === 1) {
    return { x: -p / 2, y: 0 }
    // biome-ignore lint/style/noUselessElse: <explanation>
  } else {
    return { x: p / 2, y: 0 }
  }
}

export const melfWithoutParsing = (parameters: z.infer<typeof melf_def>) => {
  const pads: AnyCircuitElement[] = []

  for (let i = 1; i <= parameters.num_pins; i++) {
    const { x, y } = getMelfCoords({
      pn: i,
      p: length.parse(parameters.p),
    })
    pads.push(
      rectpad(
        i,
        x,
        y,
        length.parse(parameters.pl),
        length.parse(parameters.pw),
        0.125,
      ),
    )
  }
  return pads
}
