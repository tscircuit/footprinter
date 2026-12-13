export const splitFootprinterDefinition = (definition: string): string[] => {
  const parts: string[] = []
  let start = 0
  let depth = 0

  for (let index = 0; index < definition.length; index++) {
    const character = definition[index]
    if (character === "(") {
      depth += 1
    } else if (character === ")" && depth > 0) {
      depth -= 1
    } else if (
      character === "_" &&
      depth === 0 &&
      !definition.startsWith("metric", index + 1)
    ) {
      parts.push(definition.slice(start, index))
      start = index + 1
    }
  }

  parts.push(definition.slice(start))
  return parts
}
