import type { AnySoupElement, PcbSmtPad } from "circuit-json"
import { getQuadSidePinCounts } from "src/helpers/get-quad-side-pin-counts"
import { base_quad_def, quad, quadTransform } from "./quad"
import type { z } from "zod"

export const lcc_def = base_quad_def.extend({}).transform(quadTransform)

/**
 * LCC/PLCC packages put pin 1 in the middle of the top side and count
 * counter-clockwise from there, so pin 2 is the pad to the left of pin 1
 * (see KiCad's PLCC-20, PLCC-32, PLCC-44, PLCC-68 and PLCC-84 footprints).
 * quad() starts counting at the top of the left side, so shift every pin
 * number until pin 1 is the top center pad.
 */
const renumberFromTopCenter = (
  circuitJson: AnySoupElement[],
  parameters: Parameters<typeof getQuadSidePinCounts>[0],
) => {
  const sidePinCounts = getQuadSidePinCounts(parameters)
  const numPins = parameters.num_pins
  const pads = circuitJson.filter(
    (e): e is PcbSmtPad =>
      e.type === "pcb_smtpad" && !e.port_hints?.includes("thermalpad"),
  )
  if (sidePinCounts.top < 1 || pads.length !== numPins) return

  // quad() emits pads counter-clockwise from the top of the left side, so the
  // top side comes last and runs from right to left
  const topRightPadIndex =
    sidePinCounts.left + sidePinCounts.bottom + sidePinCounts.right
  const padsLeftOfCenter = Math.floor((sidePinCounts.top - 1) / 2)
  const topCenterPadIndex =
    topRightPadIndex + sidePinCounts.top - 1 - padsLeftOfCenter
  const topCenterPin = Number(pads[topCenterPadIndex]?.port_hints?.[0])
  if (!Number.isInteger(topCenterPin)) return

  for (const pad of pads) {
    const pin = Number(pad.port_hints?.[0])
    if (!Number.isInteger(pin)) continue
    const newPin = ((((pin - topCenterPin) % numPins) + numPins) % numPins) + 1
    pad.port_hints = [newPin.toString()]
  }
}

export const lcc = (
  parameters: z.input<typeof lcc_def>,
): { circuitJson: AnySoupElement[]; parameters: any } => {
  parameters.legsoutside = false
  if (!parameters.pl) {
    parameters.pl = 1.0
  }
  if (!parameters.pw) {
    parameters.pw = 0.6
  }
  const result = quad(parameters)
  if (!parameters.startingpin) {
    renumberFromTopCenter(result.circuitJson, result.parameters)
  }
  return result
}
