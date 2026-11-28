// Helpers for working with the profile's favorite colors (hex codes like '#1e3a8a').

function toRgb(hex) {
  const n = parseInt(hex.replace('#', ''), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function toHex([r, g, b]) {
  return `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`
}

// Blends `hex` toward `other` by `amount` (0 = unchanged, 1 = all `other`).
function mix(hex, other, amount) {
  const a = toRgb(hex)
  const b = toRgb(other)
  return toHex(a.map((v, i) => v + (b[i] - v) * amount))
}

// True when a color is dark enough that white text reads better on it than black text.
export function isDark(hex) {
  const [r, g, b] = toRgb(hex)
  // Perceived brightness (0-255): green looks brightest to our eyes, blue the dimmest.
  return 0.299 * r + 0.587 * g + 0.114 * b < 150
}

// True for shades of red (including pinks like blush), which would blend in with the
// calendar's red show days. Works on hue: reds sit at the very start/end of the color wheel.
export function isReddish(hex) {
  const [r, g, b] = toRgb(hex).map((v) => v / 255)
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const delta = max - min
  if (delta < 0.08) return false // grays, white and black have no real hue
  let hue
  if (max === r) hue = (60 * ((g - b) / delta) + 360) % 360
  else if (max === g) hue = 60 * ((b - r) / delta) + 120
  else hue = 60 * ((r - g) / delta) + 240
  const lightness = (max + min) / 2
  const saturation = delta / (1 - Math.abs(2 * lightness - 1))
  return (hue <= 15 || hue >= 345) && saturation >= 0.3
}

// A border + fill pair made from one color, for highlighting with black text on top:
//   dark color  -> the color itself is the border, a pale tint of it is the fill
//   light color -> a darker shade of it is the border, the color itself is the fill
// Either way the fill stays light enough for black text and the border stands out.
export function shadesFor(hex) {
  if (isDark(hex)) return { border: hex, fill: mix(hex, '#ffffff', 0.82) }
  return { border: mix(hex, '#000000', 0.45), fill: hex }
}
