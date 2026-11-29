export const getCapsuleSpan = ({
  width,
  height,
  ccwRotation = 0,
}: {
  width: number
  height: number
  ccwRotation?: number
}): [number, number] => {
  const angle = (ccwRotation * Math.PI) / 180
  const cos = Math.abs(Math.cos(angle))
  const sin = Math.abs(Math.sin(angle))
  return width >= height
    ? [(width - height) * cos + height, (width - height) * sin + height]
    : [(height - width) * sin + width, (height - width) * cos + width]
}
