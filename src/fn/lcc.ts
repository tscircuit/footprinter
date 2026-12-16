import type { AnySoupElement } from "circuit-json"
import type { z } from "zod"
import { getQuadSidePinCounts } from "../helpers/get-quad-side-pin-counts"
import { base_quad_def, quad, quadTransform } from "./quad"

export const lcc_def = base_quad_def.extend({}).transform(quadTransform)

export const lcc = (
  parameters: z.input<typeof lcc_def>,
): { circuitJson: AnySoupElement[]; parameters: any } => {
  const hasExplicitStartingPin = parameters.startingpin !== undefined
  parameters.legsoutside = false
  if (!parameters.pl) {
    parameters.pl = 1.0
  }
  if (!parameters.pw) {
    parameters.pw = 0.6
  }
  const result = quad(parameters)

  if (!hasExplicitStartingPin) {
    const numPins = result.parameters.num_pins
    const sidePinCounts = getQuadSidePinCounts(result.parameters)
    if (Number.isInteger(numPins) && numPins > 0 && sidePinCounts.top > 0) {
      const topMiddlePos = Math.floor(sidePinCounts.top / 2)
      const topMiddlePhysicalIndex =
        sidePinCounts.left +
        sidePinCounts.bottom +
        sidePinCounts.right +
        1 +
        topMiddlePos
      const isCcw = result.parameters.ccw !== false && !(parameters as any).cw
      const pin1QuadPin = isCcw
        ? topMiddlePhysicalIndex
        : ((numPins - topMiddlePhysicalIndex + 1) % numPins) + 1

      for (const element of result.circuitJson) {
        if (
          element.type !== "pcb_smtpad" ||
          !Array.isArray(element.port_hints)
        ) {
          continue
        }
        element.port_hints = element.port_hints.map((hint) => {
          const parsed = Number(hint)
          if (!Number.isInteger(parsed) || parsed < 1 || parsed > numPins) {
            return hint
          }
          const rotated = ((parsed - pin1QuadPin + numPins) % numPins) + 1
          return String(rotated)
        })
      }
    }
  }

  return result
}
