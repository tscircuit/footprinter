import { expect, test } from "bun:test"
import { cju } from "@tscircuit/circuit-json-util"
import { convertCircuitJsonToPcbSvg } from "circuit-to-svg"
import { fp } from "../src/footprinter"
import { function_call } from "../src/helpers/zod/function-call"

test("function_call parses empty parens as empty array and trims comma-separated arguments", async () => {
  expect(function_call.parse("()")).toEqual([])
  expect(function_call.parse("( )")).toEqual([])
  expect(function_call.parse("(A1, B2)")).toEqual(["A1", "B2"])
  expect(function_call.parse("(1, 3, 5)")).toEqual([1, 3, 5])

  expect(
    cju(fp.string("dfn8_missing()").circuitJson()).pcb_smtpad.list(),
  ).toHaveLength(8)
  expect(
    cju(fp.string("smdslideswitch7_missing()").circuitJson()).pcb_smtpad.list(),
  ).toHaveLength(7)
  expect(
    cju(fp.string("bga12_grid4x4_missing()").circuitJson()).pcb_smtpad.list(),
  ).toHaveLength(12)

  const bgaCircuit = fp.string("bga14_grid4x4_missing(A1, B2)").circuitJson()
  expect(cju(bgaCircuit).pcb_smtpad.list()).toHaveLength(14)

  const svgContent = convertCircuitJsonToPcbSvg(bgaCircuit)
  await expect(svgContent).toMatchSvgSnapshot(import.meta.path)
})
