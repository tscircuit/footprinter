import { expect, test } from "bun:test"
import { fp } from "../src/footprinter"

for (const footprint of ["quad10", "qfn10"]) {
  test(`${footprint} without side pin counts throws`, () => {
    expect(() => fp.string(footprint).circuitJson()).toThrow(
      "Quad pin count must be a positive multiple of 4 unless leftpins, toppins, rightpins, and bottompins are specified explicitly, got 10",
    )
  })
}

test("qfn10_leftpins1_toppins4_rightpins1_bottompins4", () => {
  const pads = fp
    .string("qfn10_leftpins1_toppins4_rightpins1_bottompins4")
    .circuitJson()
    .filter((element) => element.type === "pcb_smtpad")
  const padsBySide = { left: 0, top: 0, right: 0, bottom: 0 }
  for (const pad of pads) {
    if (pad.shape !== "rect") throw new Error(`Unexpected shape ${pad.shape}`)
    if (pad.width > pad.height) padsBySide[pad.x < 0 ? "left" : "right"]++
    else padsBySide[pad.y < 0 ? "bottom" : "top"]++
  }

  expect(padsBySide).toEqual({ left: 1, top: 4, right: 1, bottom: 4 })
})
