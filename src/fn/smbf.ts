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

export const smbf_def = base_def.extend({
  fn: z.string(),
  num_pins: z.literal(2).default(2),
  w: z.string().default("6.5mm"),
  h: z.string().default("3mm"),
  pl: z.string().default("1.75mm"),
  pw: z.string().default("2.40mm"),
  p: z.string().default("4.75mm"),
})

export const smbf = (
  raw_params: z.input<typeof smbf_def>,
): { circuitJson: AnyCircuitElement[]; parameters: any } => {
  const parameters = smbf_def.parse(raw_params)

  // Define silkscreen reference text
  const silkscreenRefText: SilkscreenRef = silkscreenRef(
    0,
    length.parse(parameters.h) - 0.5,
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
        x: -length.parse(parameters.w) / 2 - 0.3,
        y: length.parse(parameters.h) / 2,
      },
      {
        x: -length.parse(parameters.w) / 2 - 0.3,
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

  const courtyardWidthMm = 7.0
  const courtyardHeightMm = 3.5
  const courtyard: PcbCourtyardRect = {
    type: "pcb_courtyard_rect",
    pcb_courtyard_rect_id: "",
    pcb_component_id: "",
    center: { x: 0, y: 0 },
    width: courtyardWidthMm,
    height: courtyardHeightMm,
    layer: "top",
  }

  const pads = smbfWithoutParsing(parameters)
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

// Get coordinates for smbf pads
export const getSmbfCoords = (parameters: {
  pn: number
  p: number
}) => {
  const { pn, p } = parameters

  if (pn === 1) {
    return { x: -p / 2, y: 0 }
  }
  return { x: p / 2, y: 0 }
}

// Function to generate smbf pads
export const smbfWithoutParsing = (parameters: z.infer<typeof smbf_def>) => {
  const pads: AnyCircuitElement[] = []
  const p = length.parse(parameters.p)
  const pl = length.parse(parameters.pl)
  const pw = length.parse(parameters.pw)
  const cornerRadius = 0.125

  for (let i = 1; i <= parameters.num_pins; i++) {
    const { x, y } = getSmbfCoords({
      pn: i,
      p,
    })
    pads.push(rectpad(i, x, y, pl, pw, cornerRadius))
  }
  return pads
}
