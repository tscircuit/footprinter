import { z } from "zod"

export const function_call = z
  .string()
  .or(z.array(z.any()))
  .transform((a) => {
    if (Array.isArray(a)) return a
    const inner = a.startsWith("(") && a.endsWith(")") ? a.slice(1, -1) : a
    return inner
      .split(",")
      .map((v) => v.trim())
      .filter((v) => v.length > 0)
      .map((v) => {
        const numVal = Number(v)
        return Number.isNaN(numVal) ? v : numVal
      })
  })
  .pipe(z.array(z.string().or(z.number())))
