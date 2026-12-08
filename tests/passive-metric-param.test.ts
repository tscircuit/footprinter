import { expect, test } from "bun:test"
import { convertCircuitJsonToPcbSvg } from "circuit-to-svg"
import { fp } from "../src/footprinter"

const families = ["res", "cap", "led", "diode"] as const

test.each(families)(
  "%s_metric1608 matches the metric builder and the suffix form",
  (family) => {
    const circuitJson = fp.string(`${family}_metric1608`).circuitJson()

    // A footprinter string maps to builder calls, so `_metric1608` must select
    // the same size as `.metric("1608")`, just like `_imperial0603` selects
    // the same size as `.imperial("0603")`.
    expect(circuitJson).toEqual(
      fp.string(`${family}_imperial0603`).circuitJson(),
    )
    const isPad = (e: { type: string }) => e.type === "pcb_smtpad"
    expect(circuitJson.filter(isPad)).toEqual(
      fp()[family]().metric("1608").circuitJson().filter(isPad),
    )

    expect(circuitJson.filter(isPad)).toHaveLength(2)
    expect(convertCircuitJsonToPcbSvg(circuitJson)).toMatchSvgSnapshot(
      import.meta.path,
      `${family}_metric1608`,
    )
  },
)

test("metric param keeps the modifiers that follow it", () => {
  const circuitJson = fp.string("cap_metric1005_polarized").circuitJson()
  expect(circuitJson).toEqual(
    fp.string("cap1005_metric_polarized").circuitJson(),
  )
  expect(convertCircuitJsonToPcbSvg(circuitJson)).toMatchSvgSnapshot(
    import.meta.path,
    "cap_metric1005_polarized",
  )
})

test("the size_metric suffix form is unchanged", () => {
  expect(fp.string("res1608_metric").circuitJson()).toEqual(
    fp.string("res0603").circuitJson(),
  )
  expect(fp.string("cap1005_metric_pw0.6mm").json()).toMatchObject({
    metric: "1005",
    pw: "0.6mm",
  })
})
