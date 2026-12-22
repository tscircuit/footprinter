import { test, expect } from "bun:test"
import { convertCircuitJsonToPcbSvg } from "circuit-to-svg"
import { solderjumper } from "../src/fn/solderjumper"
import { fp } from "src"

test("solderjumper 2-pin no bridge", () => {
  const result = solderjumper({ num_pins: 2 })
  expect(result.circuitJson.filter((e) => e.type === "pcb_smtpad").length).toBe(
    2,
  )
  expect(result.circuitJson.find((e) => e.type === "pcb_trace")).toBeUndefined()
  const svg = convertCircuitJsonToPcbSvg(result.circuitJson, {
    showCourtyards: true,
  })
  expect(svg).toMatchSvgSnapshot(import.meta.path, "solderjumper2")
})

test("solderjumper 3-pin bridge 1-2", () => {
  const result = solderjumper({ num_pins: 3, bridged: "12" })
  expect(result.circuitJson.filter((e) => e.type === "pcb_smtpad").length).toBe(
    3,
  )
  const trace = result.circuitJson.find((e) => e.type === "pcb_trace")
  expect(trace).toBeDefined()
  if (trace && Array.isArray(trace.route) && trace.route[0] && trace.route[1]) {
    expect(trace.route[0].x).toBe(0.75)
    expect(trace.route[1].x).toBe(1.79)
  }
  const svg = convertCircuitJsonToPcbSvg(result.circuitJson, {
    showCourtyards: true,
  })
  expect(svg).toMatchSvgSnapshot(import.meta.path, "solderjumper3_bridged12")
})

test("solderjumper 3-pin bridge 1-2-3", () => {
  const result = solderjumper({ num_pins: 3, bridged: "123" })
  expect(result.circuitJson.filter((e) => e.type === "pcb_smtpad").length).toBe(
    3,
  )
  const traces = result.circuitJson.filter((e) => e.type === "pcb_trace")
  expect(traces.length).toBe(2)
  if (
    traces[0] &&
    Array.isArray(traces[0].route) &&
    traces[0].route[0] &&
    traces[0].route[1] &&
    traces[1] &&
    Array.isArray(traces[1].route) &&
    traces[1].route[0] &&
    traces[1].route[1]
  ) {
    expect(traces[0].route[0].x).toBe(0.75)
    expect(traces[0].route[1].x).toBe(1.79)
    expect(traces[1].route[0].x).toBe(3.29)
    expect(traces[1].route[1].x).toBe(4.33)
  }
  const svg = convertCircuitJsonToPcbSvg(result.circuitJson)
  expect(svg).toMatchSvgSnapshot(import.meta.path, "solderjumper3_bridged123")
})

test("solderjumper 2-pin custom pitch", () => {
  const circuitJson = solderjumper({
    num_pins: 2,
    bridged: "12",
    p: 6.0,
  }).circuitJson
  const trace = circuitJson.find((e) => e.type === "pcb_trace")
  expect(trace).toBeDefined()
  if (trace && Array.isArray(trace.route) && trace.route[0] && trace.route[1]) {
    expect(trace.route[0].x).toBe(0.75)
    expect(trace.route[1].x).toBe(5.25)
  }
  const svg = convertCircuitJsonToPcbSvg(circuitJson, { showCourtyards: true })
  expect(svg).toMatchSvgSnapshot(import.meta.path, "solderjumper2bridged12p6")
})

test("solderjumper 2-pin custom pad size", () => {
  const circuitJson = fp
    .string("solderjumper2_bridged12_pw2_ph0.5")
    .circuitJson()
  const pads = circuitJson.filter((e) => e.type === "pcb_smtpad")
  expect(pads.length).toBe(2)
  const svg = convertCircuitJsonToPcbSvg(circuitJson)
  expect(svg).toMatchSvgSnapshot(
    import.meta.path,
    "solderjumper2bridged12pw2ph0.5",
  )
})

test("solderjumper rejects out-of-range bridged pins", () => {
  expect(() => solderjumper({ num_pins: 2, bridged: "13" })).toThrow(
    /between 1 and 2/,
  )
  expect(() => fp.string("solderjumper2_bridged13").circuitJson()).toThrow(
    /between 1 and 2/,
  )
  expect(() => solderjumper({ num_pins: 2, bridged: "01" })).toThrow(
    /between 1 and 2/,
  )
  expect(() => solderjumper({ num_pins: 3, bridged: "14" })).toThrow(
    /between 1 and 3/,
  )
})

test("solderjumper rejects duplicate or malformed bridged values", () => {
  expect(() => solderjumper({ num_pins: 2, bridged: "11" })).toThrow(
    /duplicate/i,
  )
  expect(() => fp.string("solderjumper3_bridged121").circuitJson()).toThrow(
    /duplicate/i,
  )
  expect(() => solderjumper({ num_pins: 2, bridged: "1" })).toThrow(
    /at least 2 pins/i,
  )
  expect(() => solderjumper({ num_pins: 2, bridged: "1a" })).toThrow(
    /Invalid bridged value/,
  )
  expect(() => solderjumper({ num_pins: 2, bridged: "1 2" })).toThrow(
    /Invalid bridged value/,
  )
})

test("solderjumper supports reverse-order bridged pins", () => {
  const result = solderjumper({ num_pins: 3, bridged: "32" })
  const traces = result.circuitJson.filter((e) => e.type === "pcb_trace")
  expect(traces.length).toBe(1)
  const trace = traces[0]
  if (trace && Array.isArray(trace.route) && trace.route[0] && trace.route[1]) {
    expect(trace.route[0].x).toBe(4.33)
    expect(trace.route[1].x).toBe(3.29)
  }
})
