import { expect, test } from "bun:test"
import type { PcbFabricationNoteText } from "circuit-json"
import { fp } from "../src/footprinter"

const getPolarityTextPositions = (footprint: string) => {
  const texts = fp
    .string(footprint)
    .circuitJson()
    .filter(
      (element): element is PcbFabricationNoteText =>
        element.type === "pcb_fabrication_note_text",
    )
  const plus = texts.find((text) => text.text === "+")
  const minus = texts.find((text) => text.text === "-")
  return {
    plusX: plus?.anchor_position.x,
    minusX: minus?.anchor_position.x,
  }
}

test("do219ad and sod323he infer the opposite pin when only cathodepin or anodepin is set", () => {
  for (const pkg of ["do219ad", "sod323he"] as const) {
    expect(fp.string(`${pkg}_cathodepin2`).json()).toMatchObject({
      cathodepin: 2,
      anodepin: 1,
    })
    expect(fp.string(`${pkg}_anodepin1`).json()).toMatchObject({
      cathodepin: 2,
      anodepin: 1,
    })
    expect(fp.string(`${pkg}_cathodepin1`).json()).toMatchObject({
      cathodepin: 1,
      anodepin: 2,
    })
    expect(fp.string(`${pkg}_anodepin2`).json()).toMatchObject({
      cathodepin: 1,
      anodepin: 2,
    })

    const defaultPolarity = getPolarityTextPositions(pkg)
    const cathode2Polarity = getPolarityTextPositions(`${pkg}_cathodepin2`)
    const anode1Polarity = getPolarityTextPositions(`${pkg}_anodepin1`)

    // Default has cathode on pin 1 (left) and anode on pin 2 (right).
    expect(defaultPolarity.minusX!).toBeLessThan(defaultPolarity.plusX!)

    // Setting cathodepin2 or anodepin1 flips anode (+) to left and cathode (-) to right.
    expect(cathode2Polarity.plusX!).toBeLessThan(cathode2Polarity.minusX!)
    expect(anode1Polarity).toEqual(cathode2Polarity)
  }
})

test("builder API supports single-sided polarity overrides on do219ad and sod323he", () => {
  const do219adCircuit = fp().do219ad().cathodepin(2).circuitJson()
  const sod323heCircuit = fp().sod323he().anodepin(1).circuitJson()

  expect(do219adCircuit).toEqual(fp.string("do219ad_cathodepin2").circuitJson())
  expect(sod323heCircuit).toEqual(fp.string("sod323he_anodepin1").circuitJson())
})

test("explicit conflicting cathodepin and anodepin still throw", () => {
  expect(() => fp.string("do219ad_cathodepin1_anodepin1").json()).toThrow(
    "anode and cathode must use different pins",
  )
  expect(() => fp.string("do219ad_cathodepin2_anodepin2").json()).toThrow(
    "anode and cathode must use different pins",
  )
  expect(() => fp.string("sod323he_cathodepin2_anodepin2").json()).toThrow(
    "anode and cathode must use different pins",
  )
})
