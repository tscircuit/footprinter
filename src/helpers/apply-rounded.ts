import { mm } from "@tscircuit/mm"
import type { AnyCircuitElement } from "circuit-json"

const clampRadius = (radius: number, width: number, height: number) =>
  Math.max(0, Math.min(radius, width / 2, height / 2))

export const applyRounded = (
  elements: AnyCircuitElement[],
  rounded: number | string | undefined,
): AnyCircuitElement[] => {
  if (rounded === undefined) return elements

  const radius = mm(rounded)
  if (!Number.isFinite(radius) || radius < 0) {
    throw new Error(
      `rounded radius must be a non-negative length, got "${rounded}"`,
    )
  }

  for (const element of elements) {
    if (
      element.type === "pcb_smtpad" &&
      (element.shape === "rect" || element.shape === "rotated_rect") &&
      typeof element.width === "number" &&
      Number.isFinite(element.width) &&
      typeof element.height === "number" &&
      Number.isFinite(element.height)
    ) {
      element.corner_radius = clampRadius(radius, element.width, element.height)
    }

    if (
      element.type === "pcb_plated_hole" &&
      "rect_pad_width" in element &&
      "rect_pad_height" in element &&
      typeof element.rect_pad_width === "number" &&
      Number.isFinite(element.rect_pad_width) &&
      typeof element.rect_pad_height === "number" &&
      Number.isFinite(element.rect_pad_height)
    ) {
      element.rect_border_radius = clampRadius(
        radius,
        element.rect_pad_width,
        element.rect_pad_height,
      )
    }
  }

  return elements
}
