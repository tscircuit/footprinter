import {
  length,
  type AnyCircuitElement,
  type PcbCourtyardRect,
} from "circuit-json"
import { z } from "zod"
import { platedhole } from "../helpers/platedhole"
import { silkscreenpath } from "../helpers/silkscreenpath"
import { silkscreenRef, type SilkscreenRef } from "src/helpers/silkscreenRef"
import { base_def } from "../helpers/zod/base_def"

export const pushbutton_def = base_def.extend({
  fn: z.literal("pushbutton"),
  w: length.default(4.5),
  h: length.default(6.5),
  id: length.default(1),
  od: length.default(1.2),
})

export const pushbutton = (
  raw_params: z.input<typeof pushbutton_def>,
): { circuitJson: AnyCircuitElement[]; parameters: any } => {
  const parameters = pushbutton_def.parse(raw_params)

  const width = parameters.w
  const height = parameters.h
  const holeDiameter = parameters.id
  const padOuterRadius = (holeDiameter * 1.5) / 2
  // Fabs clip silkscreen that lands on exposed copper, so the pin pair lines
  // stop 0.2 mm (plus half the 0.1 mm stroke) before each pad.
  const pinPairLineHalfHeight = Math.max(0, height / 2 - padOuterRadius - 0.25)

  const holes: AnyCircuitElement[] = [
    platedhole(1, -width / 2, height / 2, holeDiameter, holeDiameter * 1.5),
    platedhole(2, -width / 2, -height / 2, holeDiameter, holeDiameter * 1.5),
    platedhole(3, width / 2, -height / 2, holeDiameter, holeDiameter * 1.5),
    platedhole(4, width / 2, height / 2, holeDiameter, holeDiameter * 1.5),
  ]

  const silkscreenLines: AnyCircuitElement[] = [
    // Vertical lines indicating connections
    silkscreenpath([
      { x: -width / 2, y: -pinPairLineHalfHeight },
      { x: -width / 2, y: pinPairLineHalfHeight },
    ]),
    silkscreenpath([
      { x: width / 2, y: -pinPairLineHalfHeight },
      { x: width / 2, y: pinPairLineHalfHeight },
    ]),
    // Center indicating latch
    silkscreenpath([
      { x: -width / 2, y: 0 },
      { x: -width / 5, y: 0 },
      { x: ((width / 5) * 1) / Math.sqrt(2), y: height / 8 },
    ]),
    silkscreenpath([
      { x: width / 2, y: 0 },
      { x: width / 5, y: 0 },
    ]),
  ]
  const silkscreenRefText: SilkscreenRef = silkscreenRef(
    0,
    height / 2 + 0.4,
    0.5,
  )

  const pinRowSpanX = width
  const pinRowSpanY = height
  const padOuterHalfWidth = pinRowSpanX / 2 + padOuterRadius
  const padOuterHalfHeight = pinRowSpanY / 2 + padOuterRadius
  const courtyardHalfWidth = padOuterHalfWidth + 0.5
  const courtyardHalfHeight = padOuterHalfHeight + 0.5
  const courtyard: PcbCourtyardRect = {
    type: "pcb_courtyard_rect",
    pcb_courtyard_rect_id: "",
    pcb_component_id: "",
    center: { x: 0, y: 0 },
    width: 2 * courtyardHalfWidth,
    height: 2 * courtyardHalfHeight,
    layer: "top",
  }

  return {
    circuitJson: [...holes, ...silkscreenLines, silkscreenRefText, courtyard],
    parameters,
  }
}
