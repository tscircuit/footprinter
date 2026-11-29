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
  od: length.optional(),
})

export const pushbutton = (
  raw_params: z.input<typeof pushbutton_def>,
): { circuitJson: AnyCircuitElement[]; parameters: any } => {
  const parameters = pushbutton_def.parse(raw_params)

  const width = parameters.w
  const height = parameters.h
  const holeDiameter = parameters.id
  const outerDiameter = parameters.od ?? holeDiameter * 1.5
  if (outerDiameter < holeDiameter) {
    throw new Error("pushbutton od must be greater than or equal to id")
  }

  const holes: AnyCircuitElement[] = [
    platedhole(1, -width / 2, height / 2, holeDiameter, outerDiameter),
    platedhole(2, -width / 2, -height / 2, holeDiameter, outerDiameter),
    platedhole(3, width / 2, -height / 2, holeDiameter, outerDiameter),
    platedhole(4, width / 2, height / 2, holeDiameter, outerDiameter),
  ]

  const silkscreenLines: AnyCircuitElement[] = [
    // Vertical lines indicating connections
    silkscreenpath([
      { x: -width / 2, y: -height / 2 },
      { x: -width / 2, y: height / 2 },
    ]),
    silkscreenpath([
      { x: width / 2, y: -height / 2 },
      { x: width / 2, y: height / 2 },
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

  const padOuterRadius = outerDiameter / 2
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
