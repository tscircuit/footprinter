import { expect, test } from "bun:test"
import * as FOOTPRINT_FN from "../src/fn"
import { fp } from "../src/footprinter"

const FOOTPRINT_SAMPLES: Record<string, string[]> = {
  vson: ["VSON8_grid1.5x2mm_P0.5mm_w1.075mm_pinw0.575mm_pinh0.35mm"],
  res: ["0402", "0603", "0805", "1206"],
  cap: ["cap0402", "cap0603", "cap0805"],
  led: ["led0402", "led0603"],
  diode: ["diode0402", "diode0603"],
  to220f: ["to220f", "to220f_3"],
  m2host: ["m2host"],
  smtpad: ["smtpad_circle_d1", "smtpad_rect_w1_h1"],
  pad: ["pad_w1_h1"],
  platedhole: ["platedhole_d1_id0.5"],
}

test("every footprinter footprint emits a {REF} silkscreen reference designator", () => {
  const missing: string[] = []

  for (const name of Object.keys(FOOTPRINT_FN)) {
    const candidates = FOOTPRINT_SAMPLES[name] ?? [
      name,
      `${name}4`,
      `${name}8`,
      `${name}2`,
    ]

    let tested = false
    for (const def of candidates) {
      try {
        const circuitJson = fp.string(def).circuitJson()
        tested = true
        const hasRef = circuitJson.some(
          (el) => el.type === "pcb_silkscreen_text" && el.text === "{REF}",
        )
        if (!hasRef) {
          missing.push(`${name} (${def})`)
        }
        if (!FOOTPRINT_SAMPLES[name]) break
      } catch {
        // Try next default pin-count candidate
      }
    }

    expect(tested).toBe(true)
  }

  expect(missing).toEqual([])
})

test("m2host emits {REF} silkscreen clear of copper and honors norefdes", () => {
  const elements = fp.string("m2host").circuitJson()
  const refTexts = elements.filter(
    (el) => el.type === "pcb_silkscreen_text" && el.text === "{REF}",
  )
  expect(refTexts).toHaveLength(1)

  const ref = refTexts[0]!
  expect(ref.type).toBe("pcb_silkscreen_text")
  if (ref.type === "pcb_silkscreen_text") {
    const pads = elements.filter((el) => el.type === "pcb_smtpad")
    const maxPadY = Math.max(
      ...pads.map((p) => (p.shape === "rect" ? p.y + p.height / 2 : 0)),
    )
    expect(ref.anchor_position.x).toBeCloseTo(0, 5)
    expect(ref.anchor_position.y).toBeGreaterThan(maxPadY)
  }

  const noRefElements = fp.string("m2host_norefdes").circuitJson()
  const noRefTexts = noRefElements.filter(
    (el) => el.type === "pcb_silkscreen_text" && el.text === "{REF}",
  )
  expect(noRefTexts).toHaveLength(0)
})
