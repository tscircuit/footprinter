import {
  type AnyCircuitElement,
  type AnySoupElement,
  length,
} from "circuit-json"
import * as FOOTPRINT_FN from "./fn"
import type { BgaPinNumbering } from "./fn/bga"
import type { PinrowPinNumbering } from "./fn/pinrow"
import { applyNoRefDes } from "./helpers/apply-norefdes"
import { applyNoSilkscreen } from "./helpers/apply-nosilkscreen"
import { applyOrigin } from "./helpers/apply-origin"
import { applyPin1Location } from "./helpers/apply-pin1-location"
import { applyRounded } from "./helpers/apply-rounded"
import { isNotNull } from "./helpers/is-not-null"
import { footprintSizes } from "./helpers/passive-fn"
import {
  type FootprinterStringOptions,
  resolvePassiveFootprintDefinition,
} from "./helpers/resolve-passive-footprint-definition"
import type { AnyFootprinterDefinitionOutput } from "./helpers/zod/AnyFootprinterDefinitionOutput"
import { type Pin1Location, pin1_location } from "./helpers/zod/pin1-location"

export type { BgaPinNumbering } from "./fn/bga"
export type { PinrowPinNumbering } from "./fn/pinrow"
export {
  type FootprinterStringOptions,
  type PassiveFootprintFamily,
  resolvePassiveFootprintDefinition,
} from "./helpers/resolve-passive-footprint-definition"

type BaseOptionKey =
  | "nonpolarized"
  | "anodepin"
  | "cathodepin"
  | "origin"
  | "norefdes"
  | "invert"
  | "faceup"
  | "nosilkscreen"
  | "rounded"
  | "pin1location"

export type FootprinterParamsBuilder<
  K extends string,
  PinNumbering extends string = BgaPinNumbering,
> = {
  [P in K | BaseOptionKey | "params" | "soup" | "circuitJson"]: P extends
    | "params"
    | "soup"
    | "circuitJson"
    ? Footprinter[P]
    : P extends "pin1location"
      ? (...location: Pin1Location) => FootprinterParamsBuilder<K, PinNumbering>
      : P extends "rounded"
        ? (radius: number | string) => FootprinterParamsBuilder<K, PinNumbering>
        : P extends "pinnumbering"
          ? (
              convention: PinNumbering,
            ) => FootprinterParamsBuilder<K, PinNumbering>
          : (
              v?: number | string | boolean,
            ) => FootprinterParamsBuilder<K, PinNumbering>
}

type CommonPassiveOptionKey =
  | "metric"
  | "imperial"
  | "tht"
  | "p"
  | "pw"
  | "ph"
  | "w"
  | "h"
  | "nonpolarized"
  | "textbottom"

export type Footprinter = {
  dip: (
    num_pins?: number,
  ) => FootprinterParamsBuilder<"w" | "p" | "id" | "od" | "wide" | "narrow">
  dpak: (
    num_pins?: number,
  ) => FootprinterParamsBuilder<
    "p" | "pw" | "pl" | "tabw" | "tabh" | "span" | "w" | "h"
  >
  d2pak: (
    num_pins?: number,
  ) => FootprinterParamsBuilder<
    "p" | "pw" | "pl" | "tabw" | "tabh" | "span" | "w" | "h"
  >
  to252: (
    num_pins?: number,
  ) => FootprinterParamsBuilder<
    "p" | "pw" | "pl" | "tabw" | "tabh" | "span" | "w" | "h"
  >
  to263: (
    num_pins?: number,
  ) => FootprinterParamsBuilder<
    "p" | "pw" | "pl" | "tabw" | "tabh" | "span" | "w" | "h"
  >
  cap: () => FootprinterParamsBuilder<
    CommonPassiveOptionKey | "polarized" | "positivepin" | "negativepin"
  >
  crystal: (
    num_pins?: number,
  ) => FootprinterParamsBuilder<"px" | "py" | "pw" | "ph">
  res: () => FootprinterParamsBuilder<CommonPassiveOptionKey>
  diode: () => FootprinterParamsBuilder<CommonPassiveOptionKey>
  led: () => FootprinterParamsBuilder<CommonPassiveOptionKey>
  led2835: () => FootprinterParamsBuilder<
    "p1w" | "p2w" | "ph" | "p1x" | "p2x" | "w" | "h"
  >
  led5050: () => FootprinterParamsBuilder<
    "p" | "rowspan" | "pl" | "pw" | "w" | "h"
  >
  lr: (num_pins?: number) => FootprinterParamsBuilder<"w" | "l" | "pl" | "pr">
  qfp: (
    num_pins?: number,
  ) => FootprinterParamsBuilder<
    "w" | "p" | "id" | "od" | "wide" | "narrow" | "pillpads"
  >
  quad: (
    num_pins?: number,
  ) => FootprinterParamsBuilder<
    | "w"
    | "l"
    | "square"
    | "pl"
    | "pr"
    | "pb"
    | "pt"
    | "p"
    | "pw"
    | "ph"
    | "pillpads"
  >
  bga: (
    num_pins?: number,
  ) => FootprinterParamsBuilder<
    | "grid"
    | "p"
    | "w"
    | "h"
    | "ball"
    | "pad"
    | "missing"
    | "tlorigin"
    | "blorigin"
    | "trorigin"
    | "brorigin"
    | "circularpads"
    | "pinnumbering"
  >
  qfn: (
    num_pins?: number,
  ) => FootprinterParamsBuilder<
    | "w"
    | "h"
    | "p"
    | "px"
    | "py"
    | "pw"
    | "pl"
    | "lrpw"
    | "lrpl"
    | "leftrightpadwidth"
    | "leftrightpadlength"
    | "leftpins"
    | "toppins"
    | "rightpins"
    | "bottompins"
    | "lrpins"
    | "leftrightpins"
    | "tbpins"
    | "topbottompins"
    | "thermalpad"
    | "thermalpadcenteroffsetx"
    | "thermalpadcenteroffsety"
    | "thermalvias"
    | "thermalviapitch"
    | "thermalviaid"
    | "thermalviaod"
    | "pillpads"
    | "grid"
    | "rows"
    | "rowgap"
    | "rowspan"
    | "staggered"
    | "circularpads"
    | "pinnumbering"
    | "missing",
    "ballcoords"
  >
  tqfp: (
    num_pins?: number,
  ) => FootprinterParamsBuilder<"w" | "h" | "p" | "pillpads">
  soic: (
    num_pins?: number,
  ) => FootprinterParamsBuilder<
    | "w"
    | "p"
    | "pw"
    | "pl"
    | "id"
    | "od"
    | "pillpads"
    | "thermalpad"
    | "thermalpadcenteroffsetx"
    | "thermalpadcenteroffsety"
  >
  mlp: (
    num_pins?: number,
  ) => FootprinterParamsBuilder<"w" | "h" | "p" | "pillpads">
  ssop: (
    num_pins?: number,
  ) => FootprinterParamsBuilder<
    | "bodywidth"
    | "bodyheight"
    | "bodythickness"
    | "w"
    | "p"
    | "thermalpad"
    | "thermalpadcenteroffsetx"
    | "thermalpadcenteroffsety"
  >
  tssop: (
    num_pins?: number,
  ) => FootprinterParamsBuilder<
    | "w"
    | "p"
    | "thermalpad"
    | "thermalpadcenteroffsetx"
    | "thermalpadcenteroffsety"
  >
  dfn: (
    num_pins?: number,
  ) => FootprinterParamsBuilder<
    | "w"
    | "p"
    | "pw"
    | "pl"
    | "missing"
    | "pillpads"
    | "thermalpad"
    | "thermalpadcenteroffsetx"
    | "thermalpadcenteroffsety"
    | "thermalvias"
    | "thermalviapitch"
    | "thermalviaid"
    | "thermalviaod"
    | "cornerpads"
    | "cornerpadcutlength"
    | "bodywidth"
    | "bodylength"
    | "bodythickness"
    | "standoff"
    | "terminalinset"
    | "terminallength"
    | "terminalwidth"
    | "terminalpitch"
    | "terminalthickness"
    | "pin1terminalchamfer"
    | "pin1markwidth"
  >
  do219ad: () => FootprinterParamsBuilder<
    | "p"
    | "pw"
    | "ph"
    | "cyw"
    | "cyh"
    | "bodylength"
    | "bodywidth"
    | "bodyheight"
    | "leadspan"
    | "cathodelength"
    | "cathodewidth"
    | "anodelength"
    | "anodewidth"
    | "terminalthickness"
    | "standoff"
    | "taperinset"
    | "markingwidth"
  >
  pinrow: (
    num_pins?: number,
  ) => FootprinterParamsBuilder<
    | "p"
    | "id"
    | "od"
    | "male"
    | "female"
    | "rows"
    | "pinnumbering"
    | "smd"
    | "surfacemount"
    | "rightangle"
    | "pw"
    | "pl"
    | "pinlabeltextalignleft"
    | "pinlabeltextaligncenter"
    | "pinlabeltextalignright"
    | "pinlabelverticallyinverted"
    | "pinlabelorthogonal"
    | "nosquareplating"
    | "nopinlabels"
    | "doublesidedpinlabel"
    | "bottomsidepinlabel"
    | "silkscreenborder"
    | "silkscreenlabel"
    | "cyw"
    | "cyh",
    PinrowPinNumbering
  >
  headermodule: (
    num_pins?: number,
  ) => FootprinterParamsBuilder<
    | "p"
    | "id"
    | "od"
    | "male"
    | "female"
    | "rows"
    | "pinnumbering"
    | "smd"
    | "surfacemount"
    | "rightangle"
    | "pw"
    | "pl"
    | "pinlabeltextalignleft"
    | "pinlabeltextaligncenter"
    | "pinlabeltextalignright"
    | "pinlabelverticallyinverted"
    | "pinlabelorthogonal"
    | "nosquareplating"
    | "nopinlabels"
    | "doublesidedpinlabel"
    | "bottomsidepinlabel"
    | "silkscreenborder"
    | "silkscreenlabel"
    | "cyw"
    | "cyh",
    PinrowPinNumbering
  >
  smdpinheader: (
    num_pins?: number,
  ) => FootprinterParamsBuilder<"p" | "py" | "pw" | "ph" | "bh">
  axial: () => FootprinterParamsBuilder<"p" | "id" | "od">
  radial: () => FootprinterParamsBuilder<
    "p" | "id" | "od" | "ceramic" | "electrolytic" | "polarized"
  >
  rj45: (
    num_pins?: number,
  ) => FootprinterParamsBuilder<
    | "ledpins"
    | "firstpinleft"
    | "firstpintop"
    | "p"
    | "py"
    | "id"
    | "od"
    | "shieldx"
    | "shieldy"
    | "shieldid"
    | "shieldod"
    | "holex"
    | "holey"
    | "holed"
    | "ledx"
    | "ledp"
    | "ledy"
    | "w"
    | "h"
    | "bodyy"
  >
  hc49: () => FootprinterParamsBuilder<"p" | "id" | "od" | "w" | "h">
  to220: () => FootprinterParamsBuilder<"w" | "h" | "p" | "id" | "od">
  to220f: () => FootprinterParamsBuilder<"w" | "h" | "p" | "id" | "od">
  sot363: () => FootprinterParamsBuilder<"w" | "h" | "p" | "pl" | "pw">
  sot886: () => FootprinterParamsBuilder<"w" | "h" | "p" | "pl" | "pw">
  sot457: () => FootprinterParamsBuilder<
    | "w"
    | "p"
    | "h"
    | "pl"
    | "pw"
    | "wave"
    | "reflow"
    | "pillr"
    | "pillh"
    | "pillw"
  >
  sot563: () => FootprinterParamsBuilder<"w" | "p" | "pl" | "pw">
  sot723: () => FootprinterParamsBuilder<"w" | "h" | "pl" | "pw" | "p">
  sot23: () => FootprinterParamsBuilder<"w" | "h" | "pl" | "pw">
  sot25: () => FootprinterParamsBuilder<"w" | "h" | "pl" | "pw">
  sot: () => FootprinterParamsBuilder<"w" | "h" | "p" | "pl" | "pw">
  sot143: () => FootprinterParamsBuilder<
    "w" | "h" | "p" | "px" | "pw" | "ph" | "pin1padwidth" | "pin1centeroffsetx"
  >
  sot323: () => FootprinterParamsBuilder<"w" | "h" | "p" | "pl" | "pw">
  sot89: () => FootprinterParamsBuilder<"w" | "p" | "pl" | "pw" | "h">
  sot343: () => FootprinterParamsBuilder<"w" | "h" | "p" | "pl" | "pw">
  sod323w: () => FootprinterParamsBuilder<"w" | "h" | "p" | "pl" | "pw">
  smc: () => FootprinterParamsBuilder<"w" | "h" | "p" | "pw" | "pl">
  minimelf: () => FootprinterParamsBuilder<"w" | "h" | "p" | "pw" | "pl">
  melf: () => FootprinterParamsBuilder<"w" | "h" | "p" | "pw" | "pl">
  jst: () => FootprinterParamsBuilder<
    | "w"
    | "h"
    | "p"
    | "id"
    | "pw"
    | "pl"
    | "ph"
    | "sh"
    | "smd"
    | "mpx"
    | "mpy"
    | "mpw"
    | "mpl"
    | "mounttop"
  >
  micromelf: () => FootprinterParamsBuilder<"w" | "h" | "p" | "pw" | "pl">
  ms013: () => FootprinterParamsBuilder<"w" | "p">
  ms012: () => FootprinterParamsBuilder<"w" | "p">
  lqfp: (
    num_pins?: number,
  ) => FootprinterParamsBuilder<"w" | "h" | "pl" | "pw" | "pillpads">
  lga: (
    num_pins?: number,
  ) => FootprinterParamsBuilder<
    | "bodywidth"
    | "bodyheight"
    | "bodythickness"
    | "grid"
    | "p"
    | "px"
    | "py"
    | "lrendpitch"
    | "tbendpitch"
    | "cw"
    | "ccw"
    | "startingpin"
    | "w"
    | "h"
    | "pl"
    | "pw"
    | "pillpads"
  >
  sma: () => FootprinterParamsBuilder<"w" | "h" | "p" | "pl" | "pw">
  smf: () => FootprinterParamsBuilder<"w" | "h" | "p" | "pl" | "pw">
  smb: () => FootprinterParamsBuilder<"w" | "h" | "p" | "pl" | "pw">
  smbf: () => FootprinterParamsBuilder<"w" | "h" | "p" | "pl" | "pw">
  potentiometer: () => FootprinterParamsBuilder<
    "w" | "h" | "p" | "id" | "od" | "pw" | "ca"
  >
  electrolytic: () => FootprinterParamsBuilder<"d" | "p" | "id" | "od">
  sod923: () => FootprinterParamsBuilder<"w" | "h" | "p" | "pl" | "pw">
  sod323: () => FootprinterParamsBuilder<"w" | "h" | "p" | "pl" | "pw">
  sod323he: () => FootprinterParamsBuilder<
    | "p"
    | "pw"
    | "ph"
    | "cyw"
    | "cyh"
    | "bodylength"
    | "bodywidth"
    | "bodyheight"
    | "leadspan"
    | "cathodelength"
    | "cathodewidth"
    | "anodelength"
    | "anodewidth"
    | "terminalthickness"
    | "standoff"
    | "taperinset"
    | "markingwidth"
  >
  sod80: () => FootprinterParamsBuilder<"w" | "h" | "p" | "pl" | "pw">
  sod882: () => FootprinterParamsBuilder<"w" | "h" | "p" | "pl" | "pw">
  sod882d: () => FootprinterParamsBuilder<"w" | "h" | "p" | "pl" | "pw">
  sod723: () => FootprinterParamsBuilder<"w" | "h" | "p" | "pl" | "pw">
  sod523: () => FootprinterParamsBuilder<"w" | "h" | "p" | "pl" | "pw">
  sod323f: () => FootprinterParamsBuilder<"w" | "h" | "p" | "pl" | "pw">
  sod323fl: () => FootprinterParamsBuilder<"w" | "h" | "p" | "pl" | "pw">
  sod128: () => FootprinterParamsBuilder<"w" | "h" | "p" | "pl" | "pw">
  sod123f: () => FootprinterParamsBuilder<"w" | "h" | "p" | "pl" | "pw">
  sod123fl: () => FootprinterParamsBuilder<"w" | "h" | "p" | "pl" | "pw">
  sod123: () => FootprinterParamsBuilder<"w" | "h" | "p" | "pl" | "pw">
  sod123w: () => FootprinterParamsBuilder<"w" | "h" | "p" | "pl" | "pw">
  sod110: () => FootprinterParamsBuilder<"w" | "h" | "p" | "pl" | "pw">
  to92: () => FootprinterParamsBuilder<"w" | "h" | "p" | "id" | "od" | "inline">
  to92s: () => FootprinterParamsBuilder<"w" | "h" | "p" | "id" | "od">
  to92l: () => FootprinterParamsBuilder<"w" | "h" | "p" | "id" | "od">
  sot223: () => FootprinterParamsBuilder<
    "w" | "h" | "p" | "pl" | "pw" | "tabpl" | "tabpw" | "taboffset"
  >
  m2host: () => FootprinterParamsBuilder<never>
  son: (
    num_pins?: number,
  ) => FootprinterParamsBuilder<
    "w" | "h" | "p" | "pl" | "pw" | "epw" | "eph" | "ep"
  >
  vson: (
    num_pins?: number,
  ) => FootprinterParamsBuilder<
    "p" | "w" | "grid" | "ep" | "epx" | "pinw" | "pinh"
  >
  wson: (
    num_pins?: number,
  ) => FootprinterParamsBuilder<
    "p" | "rowspan" | "pl" | "pw" | "ep" | "epw" | "eph" | "w" | "h"
  >
  vssop: (
    num_pins?: number,
  ) => FootprinterParamsBuilder<
    | "w"
    | "h"
    | "p"
    | "pl"
    | "pw"
    | "thermalpad"
    | "thermalpadcenteroffsetx"
    | "thermalpadcenteroffsety"
  >
  msop: (
    num_pins?: number,
  ) => FootprinterParamsBuilder<
    | "w"
    | "h"
    | "p"
    | "pl"
    | "pw"
    | "thermalpad"
    | "thermalpadcenteroffsetx"
    | "thermalpadcenteroffsety"
  >
  sot23w: () => FootprinterParamsBuilder<"w" | "h" | "p" | "pl" | "pw">
  pushbutton: () => FootprinterParamsBuilder<
    "tllabel" | "trlabel" | "bllabel" | "brlabel"
  >
  smdpushbutton: (
    num_pins?: number,
  ) => FootprinterParamsBuilder<"px" | "py" | "pw" | "ph">
  smdslideswitch: (
    num_pins?: number,
  ) => FootprinterParamsBuilder<
    | "signalcols"
    | "missing"
    | "p"
    | "pw"
    | "pl"
    | "mounty"
    | "mpx"
    | "mpy"
    | "mpw"
    | "mpl"
    | "holex"
    | "holey"
    | "holed"
    | "noholes"
  >
  fpc: (
    num_pins?: number,
  ) => FootprinterParamsBuilder<
    | "p"
    | "pw"
    | "pl"
    | "staggered"
    | "reverse"
    | "py"
    | "toppl"
    | "bottompl"
    | "mpx"
    | "mpy"
    | "mounttop"
    | "mpw"
    | "mpl"
  >
  stampboard: () => FootprinterParamsBuilder<
    | "w"
    | "h"
    | "left"
    | "right"
    | "top"
    | "bottom"
    | "p"
    | "pw"
    | "pl"
    | "innerhole"
    | "innerholeedgedistance"
    | "silkscreenlabels"
    | "silkscreenlabelmargin"
  >
  stampreceiver: () => FootprinterParamsBuilder<
    | "w"
    | "h"
    | "left"
    | "right"
    | "top"
    | "bottom"
    | "p"
    | "pw"
    | "pl"
    | "innerhole"
    | "innerholeedgedistance"
  >
  breakoutheaders: () => FootprinterParamsBuilder<
    "w" | "h" | "left" | "right" | "top" | "bottom" | "p" | "id" | "od"
  >
  smtpad: () => FootprinterParamsBuilder<
    | "circle"
    | "rect"
    | "square"
    | "pill"
    | "d"
    | "pd"
    | "diameter"
    | "r"
    | "pr"
    | "radius"
    | "w"
    | "pw"
    | "width"
    | "h"
    | "ph"
    | "height"
    | "s"
    | "size"
  > & {
    params: () => any
    soup: () => AnySoupElement[]
    circuitJson: () => AnyCircuitElement[]
  }
  platedhole: () => FootprinterParamsBuilder<
    "d" | "hd" | "r" | "hr" | "pd" | "pr"
  >
  smdpads: (
    num_pins?: number,
  ) => FootprinterParamsBuilder<"p" | "pw" | "ph" | "centerpadwidth">
  customsmd3: () => FootprinterParamsBuilder<
    | "sym"
    | "eqsz"
    | "w"
    | "h"
    | "r"
    | "leftmost"
    | "rightmost"
    | "topmost"
    | "bottommost"
    | "center2centerdist"
    | "edge2edgedist"
  >
  pad: () => FootprinterParamsBuilder<"w" | "h"> & {
    params: () => any
    soup: () => AnySoupElement[]
    circuitJson: () => AnyCircuitElement[]
  }
  solderjumper: (
    num_pins?: number,
  ) => FootprinterParamsBuilder<"bridged" | "p" | "pw" | "ph">
  usba: (
    num_pins?: number,
  ) => FootprinterParamsBuilder<
    | "tht"
    | "pinstart"
    | "reverse"
    | "p"
    | "centerp"
    | "id"
    | "ring"
    | "shieldspan"
    | "shieldy"
    | "shieldid"
    | "shieldring"
    | "w"
    | "h"
    | "bodybottom"
  >
  usbmicro: (
    num_pins?: number,
  ) => FootprinterParamsBuilder<
    | "frontflange"
    | "pinstart"
    | "reverse"
    | "p"
    | "pw"
    | "ph"
    | "rowy"
    | "rearspan"
    | "reary"
    | "rearhw"
    | "rearhh"
    | "rearring"
    | "frontspan"
    | "fronthw"
    | "fronthh"
    | "frontpw"
    | "frontph"
    | "tabspan"
    | "tabpw"
    | "tabph"
    | "w"
    | "bodytop"
    | "bodybottom"
  >
  usbcmidmount: (
    num_pins?: number,
  ) => FootprinterParamsBuilder<
    | "pinstart"
    | "split"
    | "reverse"
    | "noholes"
    | "rowy"
    | "ph"
    | "pw"
    | "powerpw"
    | "powerx"
    | "shellx"
    | "topy"
    | "bottomy"
    | "tophw"
    | "tophh"
    | "topring"
    | "bottomhw"
    | "bottomhh"
    | "bottomring"
    | "holex"
    | "holey"
    | "holed"
    | "shelldepth"
    | "shellwall"
    | "cavitydepth"
    | "tonguesetback"
    | "tonguethickness"
    | "bodybottom"
  >

  params: () => any
  /** @deprecated use circuitJson() instead */
  soup: () => AnySoupElement[]
  circuitJson: () => AnyCircuitElement[]
  json: () => AnyFootprinterDefinitionOutput[]
  getFootprintNames: () => string[]
}

const normalizeDefinition = (def: string): string => {
  return def
    .trim()
    .replace(/^do-219ad(?=_|$)/i, "do219ad")
    .replace(/^sod-323he(?=_|$)/i, "sod323he")
    .replace(/^pinheader(?=[\d_]|$)/i, "pinrow")
    .replace(/^d2pak(\d+)(?=_|$)/i, "d2pak_$1")
    .replace(/^to-252(?:-(\d+))?(?=_|$)/i, (_, pins) =>
      pins ? `to252_${pins}` : "to252",
    )
    .replace(/^to-263(?:-(\d+))?(?=_|$)/i, (_, pins) =>
      pins ? `to263_${pins}` : "to263",
    )
    .replace(/^sot-23(?:-(\d+))?(?=_|$)/i, (_, pins) =>
      pins ? `sot23_${pins}` : "sot23",
    )
    .replace(/^sot23-(\d+)(?=_|$)/i, "sot23_$1")
    .replace(/^sot-223-(\d+)(?=_|$)/i, "sot223_$1")
    .replace(/^to-220f-(\d+)(?=_|$)/i, "to220f_$1")
    .replace(/^jst_(ph|sh|zh|xh)_(\d+)(?=_|$)/i, "jst$2_$1")
}

const normalizeMicrometerLengths = (value: string): string =>
  value.replace(
    /([+-]?(?:\d+(?:\.\d*)?|\.\d+))\s*(?:um|µm)(?=$|[x,() ])/gi,
    (micrometerLength) =>
      `${Number(length.parse(micrometerLength).toPrecision(12))}mm`,
  )

export const string = (
  def: string,
  options: FootprinterStringOptions = {},
): Footprinter => {
  let fp = footprinter()
  const normalizedDef = normalizeDefinition(def)

  const modifiedDef = resolvePassiveFootprintDefinition(
    normalizedDef,
    options,
  ).replace(/^zh(\d+)(?=$|_)/, "jst$1_zh")

  const def_parts = modifiedDef
    .split(/_(?!metric)/) // split on '_' not followed by 'metric'
    .map((s) => {
      const fnCallMatch = s.match(/^([a-zA-Z][a-zA-Z0-9]*)(\(.*\))$/)
      if (fnCallMatch) {
        return {
          fn: fnCallMatch[1]!.toLowerCase(),
          v: fnCallMatch[2],
        }
      }
      // Pin-indexed parameters such as p1w and p2x contain a digit in the
      // parameter name. Require another value token after that name so a
      // normal pitch such as p1mm is still parsed as p + 1mm.
      const m = s.match(
        /((?:(?:p\d+|pin1)[a-zA-Z]+(?=[\(\d\.\+\-\?]))|[a-zA-Z]+)([\(\d\.\+\-\?].*)?/,
      )
      if (!m) return null
      const [, rawFn, v] = m
      if (!rawFn) return null
      const fn = rawFn.toLowerCase()
      if (v?.includes("?")) return null
      return { fn, v }
    })
    .filter(isNotNull)

  for (const { fn, v } of def_parts) {
    fp = fp[fn](v)
  }

  fp.setString(normalizedDef)

  return fp
}

export const getFootprintNames = (): string[] => {
  return Object.keys(FOOTPRINT_FN)
}

export const getFootprintSizes = (): typeof footprintSizes => {
  return footprintSizes
}

export const getFootprintNamesByType = (): {
  passiveFootprintNames: string[]
  normalFootprintNames: string[]
} => {
  const allFootprintNames = Object.keys(FOOTPRINT_FN)

  const passiveFootprintNames = allFootprintNames.filter((name) => {
    const fn = FOOTPRINT_FN[name]

    return fn.toString().includes("passive(")
  })

  return {
    passiveFootprintNames,
    normalFootprintNames: allFootprintNames.filter(
      (name) => !passiveFootprintNames.includes(name),
    ),
  }
}

export const footprinter = (): Footprinter & {
  string: typeof string
  getFootprintNames: string[]
  setString: (string) => void
} => {
  const proxy = new Proxy(
    {},
    {
      get: (target: any, prop: string) => {
        if (prop === "soup" || prop === "circuitJson") {
          if ("fn" in target && FOOTPRINT_FN[target.fn]) {
            return () => {
              const { circuitJson } = FOOTPRINT_FN[target.fn](target)
              const circuitWithoutSilkscreen = applyNoSilkscreen(
                circuitJson,
                target,
              )
              const circuitWithoutRefDes = applyNoRefDes(
                circuitWithoutSilkscreen,
                target,
              )
              const circuitWithPin1Location = applyPin1Location(
                circuitWithoutRefDes,
                target.pin1location
                  ? pin1_location.parse(target.pin1location)
                  : undefined,
              )
              const circuitWithRoundedPads = applyRounded(
                circuitWithPin1Location,
                target.rounded,
              )
              return applyOrigin(circuitWithRoundedPads, target.origin)
            }
          }

          if (!FOOTPRINT_FN[target.fn]) {
            throw new Error(
              `Invalid footprint function, got "${target.fn}"${
                target.string ? `, from string "${target.string}"` : ""
              }`,
            )
          }

          return () => {
            // TODO improve error
            throw new Error(
              `No function found for footprinter, make sure to specify .dip, .lr, .p, etc. Got "${prop}"`,
            )
          }
        }
        if (prop === "json") {
          if (!FOOTPRINT_FN[target.fn]) {
            throw new Error(
              `Invalid footprint function, got "${target.fn}"${
                target.string ? `, from string "${target.string}"` : ""
              }`,
            )
          }
          return () => FOOTPRINT_FN[target.fn](target).parameters
        }
        if (prop === "getFootprintNames") {
          return () => Object.keys(FOOTPRINT_FN)
        }
        if (prop === "params") {
          // TODO
          return () => target
        }
        if (prop === "setString") {
          return (v: string) => {
            target.string = v
            return proxy
          }
        }
        return (...values: any[]) => {
          const v = values[0]
          const normalizedValue =
            typeof v === "string" ? normalizeMicrometerLengths(v) : v
          if (Object.keys(target).length === 0) {
            if (`${prop}${v}` in FOOTPRINT_FN) {
              target[`${prop}${v}`] = true
              target.fn = `${prop}${v}`
            } else {
              target[prop] = true
              target.fn = prop
              if (
                prop === "res" ||
                prop === "cap" ||
                prop === "led" ||
                prop === "diode"
              ) {
                if (v) {
                  if (typeof v === "string" && v.includes("_metric")) {
                    target.metric = v.split("_metric")[0]
                  } else {
                    target.imperial = v // e.g., res0402, cap0603 etc.
                  }
                }
              } else {
                target.num_pins = Number.isNaN(Number.parseFloat(v))
                  ? undefined
                  : Number.parseFloat(v)
              }
            }
          } else {
            // handle dip_w or other invalid booleans
            if (!v && ["w", "h", "p"].includes(prop as string)) {
              // ignore
            } else if (
              prop === "center2centerdist" ||
              prop === "edge2edgedist"
            ) {
              const entry =
                values.length > 1
                  ? values.map((val) =>
                      typeof val === "string"
                        ? normalizeMicrometerLengths(val)
                        : val,
                    )
                  : (normalizedValue ?? true)
              if (Array.isArray(target[prop])) {
                target[prop].push(entry)
              } else if (target[prop] !== undefined) {
                target[prop] = [target[prop], entry]
              } else {
                target[prop] = [entry]
              }
            } else {
              target[prop] =
                prop === "pin1location" && values.length > 1
                  ? values
                  : (normalizedValue ?? true)
            }
          }
          return proxy
        }
      },
    },
  )
  return proxy as any
}
footprinter.string = string
footprinter.getFootprintNames = getFootprintNames

export const fp = footprinter
