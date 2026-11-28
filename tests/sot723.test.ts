import { test, expect } from "bun:test"
import { convertCircuitJsonToPcbSvg } from "circuit-to-svg"
import { fp } from "../src/footprinter"

test("sot723", () => {
  const soup = fp.string("sot723").circuitJson()
  const svgContent = convertCircuitJsonToPcbSvg(soup)
  expect(svgContent).toMatchSvgSnapshot(import.meta.path, "sot723")
})

test("sot723 pin numbering matches standard 3-pin SOT / KiCad SOT-723 layout", () => {
  const soup = fp.string("sot723").circuitJson()
  const pads = soup.filter((el: any) => el.type === "pcb_smtpad") as any[]
  const byPin = (pin: string) => pads.find((p) => p.port_hints?.includes(pin))

  expect(byPin("1")).toMatchObject({ x: -0.575, y: 0.4 })
  expect(byPin("2")).toMatchObject({ x: -0.575, y: -0.4 })
  expect(byPin("3")).toMatchObject({ x: 0.575, y: 0 })
})
