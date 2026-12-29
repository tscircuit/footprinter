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
import {
  createFabricationNoteDiodeFromCopperPads,
  getCathodePin,
} from "../helpers/create-fabrication-note-diode"

export const sma_def = base_def.extend({
  fn: z.string(),
  num_pins: z.literal(2).default(2),
  w: z.string().default("7.10mm"),
  h: z.string().default("3.40mm"),
  pl: z.string().default("2.50mm"),
  pw: z.string().default("1.80mm"),
  p: z.string().default("4.00mm"),
})

export const sma = (
  raw_params: z.input<typeof sma_def>,
): { circuitJson: AnyCircuitElement[]; parameters: any } => {
  const parameters = sma_def.parse(raw_params)

  // Define silkscreen reference text
  const silkscreenRefText: SilkscreenRef = silkscreenRef(
    0,
    length.parse(parameters.h) / 2 + 0.5,
    0.3,
  )

  // The closed end of the silkscreen marks the cathode
  const cathodePin = getCathodePin({
    anodePin: parameters.anodepin,
    cathodePin: parameters.cathodepin,
  })
  const cathodeSide = cathodePin === 1 ? -1 : 1

  const silkscreenLine: PcbSilkscreenPath = {
    type: "pcb_silkscreen_path",
    layer: "top",
    pcb_component_id: "",
    route: [
      {
        x: (-cathodeSide * length.parse(parameters.p)) / 2,
        y: length.parse(parameters.h) / 2,
      },
      {
        x: cathodeSide * (length.parse(parameters.w) / 2 + 0.5),
        y: length.parse(parameters.h) / 2,
      },
      {
        x: cathodeSide * (length.parse(parameters.w) / 2 + 0.5),
        y: -length.parse(parameters.h) / 2,
      },
      {
        x: (-cathodeSide * length.parse(parameters.p)) / 2,
        y: -length.parse(parameters.h) / 2,
      },
    ],
    stroke_width: 0.1,
    pcb_silkscreen_path_id: "",
  }

  const courtyardWidthMm = 7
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

  return {
    circuitJson: smaWithoutParsing(parameters).concat(
      ...createFabricationNoteDiodeFromCopperPads(parameters),
      silkscreenLine as AnyCircuitElement,
      silkscreenRefText as AnyCircuitElement,
      courtyard as AnyCircuitElement,
    ),
    parameters,
  }
}

// Get coordinates for sma pads
export const getSmaCoords = (parameters: {
  pn: number
  p: number
}) => {
  const { pn, p } = parameters

  if (pn === 1) {
    return { x: -p / 2, y: 0 }
  }
  return { x: p / 2, y: 0 }
}

// Function to generate sma pads
export const smaWithoutParsing = (parameters: z.infer<typeof sma_def>) => {
  const pads: AnyCircuitElement[] = []

  for (let i = 1; i <= parameters.num_pins; i++) {
    const { x, y } = getSmaCoords({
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
