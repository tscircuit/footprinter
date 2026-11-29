export const getRotatedRectSpan = ({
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
  return [width * cos + height * sin, width * sin + height * cos]
}
