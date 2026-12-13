import { string, z } from "zod"
import { platedhole } from "src/helpers/platedhole"
import type {
  AnyCircuitElement,
  PcbCourtyardRect,
  PcbSilkscreenPath,
} from "circuit-json"
import { silkscreenRef, type SilkscreenRef } from "../helpers/silkscreenRef"
import { base_def } from "../helpers/zod/base_def"

export const potentiometer_def = base_def.extend({
  fn: z.string(),
  num_pins: z.union([z.literal(3), z.literal(2)]).default(3),
  p: z.string().default("5mm"),
  id: z.string().default("1.25mm"),
  od: z.string().default("2.35mm"),
  ca: z
    .string()
    .default("14mm")
    .describe(
      "Caliper axis (width or diameter of the potentiometer body or adjustment knob)",
    ),
  w: z.string().default("5.35mm"),
  h: z.string().default("4mm"),
  string: z.string().optional(),
})

export const potentiometer_acp = (
  parameters: z.infer<typeof potentiometer_def>,
) => {
  const { p, id, od, h } = parameters
  const x = Number.parseFloat(h)
  const y = Number.parseFloat(p)
  return [
    platedhole(1, 0, y, id, od),
    platedhole(2, x, 0, id, od),
    platedhole(3, 0, -y, id, od),
  ]
}
export const potentiometer = (
  raw_params: z.input<typeof potentiometer_def>,
): { circuitJson: AnyCircuitElement[]; parameters: any } => {
  const match = raw_params.string?.match(/^potentiometer_(\d+)/)
  const numPins = match ? Number.parseInt(match[1]!, 10) : 3
  const parameters = potentiometer_def.parse({
    ...raw_params,
    num_pins: numPins,
  })

  let platedHoles: AnyCircuitElement[] = []

  if (parameters.num_pins === 3) {
    platedHoles = potentiometer_acp(parameters)
  }

  const y = Number.parseFloat(parameters.ca) / 2 + 0.15
  const x = Number.parseFloat(parameters.w)
  const od = Number.parseFloat(parameters.od) / 2 + 0.35
  const padRadius = Number.parseFloat(parameters.od) / 2
  // Fabs clip silkscreen that lands on exposed copper, so the body stubs above
  // pin 1 and below pin 3 stop 0.2 mm (plus half the 0.1 mm stroke) before
  // those pads.
  const stubStartY = Math.min(
    y,
    Math.max(y - 1.75, Number.parseFloat(parameters.p) + padRadius + 0.25),
  )
  const silkscreenBody: PcbSilkscreenPath = {
    type: "pcb_silkscreen_path",
    layer: "top",
    pcb_component_id: "",
    route: [
      { x: 0, y: stubStartY },
      { x: 0, y: y },
      { x: x, y: y },
      { x: x, y: od },
    ],
    stroke_width: 0.1,
    pcb_silkscreen_path_id: "",
  }
  const silkscreenBody2: PcbSilkscreenPath = {
    type: "pcb_silkscreen_path",
    layer: "top",
    pcb_component_id: "",
    route: [
      { x: x, y: -od },
      { x: x, y: -y },
      { x: 0, y: -y },
      { x: 0, y: -stubStartY },
    ],
    stroke_width: 0.1,
    pcb_silkscreen_path_id: "",
  }
  const W = Number.parseFloat(parameters.w) / 2
  const silkscreenRefText: SilkscreenRef = silkscreenRef(W, y + 1, 0.5)

  const pinRowSpanX = Number.parseFloat(parameters.h)
  const pinRowSpanY = Number.parseFloat(parameters.ca) / 2
  const courtyardMinX = -(padRadius + 0.25)
  const courtyardMaxX = pinRowSpanX + padRadius + 0.25
  const courtyardHalfHeight = pinRowSpanY + 0.25
  const courtyard: PcbCourtyardRect = {
    type: "pcb_courtyard_rect",
    pcb_courtyard_rect_id: "",
    pcb_component_id: "",
    center: { x: (courtyardMinX + courtyardMaxX) / 2, y: 0 },
    width: courtyardMaxX - courtyardMinX,
    height: 2 * courtyardHalfHeight,
    layer: "top",
  }

  return {
    circuitJson: [
      ...platedHoles,
      silkscreenBody,
      silkscreenBody2,
      silkscreenRefText as AnyCircuitElement,
      courtyard as AnyCircuitElement,
    ],
    parameters,
  }
}
