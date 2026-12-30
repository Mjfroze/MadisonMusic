// Helpers for working with the profile's favorite colors (hex codes like '#1e3a8a').

function toRgb(hex) {
  const n = parseInt(hex.replace('#', ''), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function toHex([r, g, b]) {
  return `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`
}

// Blends `hex` toward `other` by `amount` (0 = unchanged, 1 = all `other`).
export function mixColors(hex, other, amount) {
  return mix(hex, other, amount)
}
function mix(hex, other, amount) {
  const a = toRgb(hex)
  const b = toRgb(other)
  return toHex(a.map((v, i) => v + (b[i] - v) * amount))
}

// How bright a color looks, from 0 (black) to 1 (white): the "relative luminance" that the
// WCAG accessibility guidelines use to measure text contrast.
function luminance(hex) {
  const [r, g, b] = toRgb(hex).map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

// The contrast ratio between two colors, from 1 (identical) to 21 (black on white).
// WCAG asks for at least 4.5 for normal text.
export function contrast(hexA, hexB) {
  const [hi, lo] = [luminance(hexA), luminance(hexB)].sort((a, b) => b - a)
  return (hi + 0.05) / (lo + 0.05)
}

// True when white text reads better on a color than black text, i.e. white has the
// higher contrast. (This always picks whichever of the two is easier to read.)
// (A pattern counts as its base color.)
export function isDark(value) {
  const hex = baseColor(value)
  return contrast(hex, '#ffffff') > contrast(hex, '#000000')
}

// True for shades of red (including pinks like blush), which would blend in with the
// calendar's red show days. Works on hue: reds sit at the very start/end of the color wheel.
export function isReddish(value) {
  const [r, g, b] = toRgb(baseColor(value)).map((v) => v / 255)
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
export function shadesFor(value) {
  const hex = baseColor(value)
  if (isDark(hex)) return { border: hex, fill: mix(hex, '#ffffff', 0.82) }
  return { border: mix(hex, '#000000', 0.45), fill: hex }
}

// The colors for an icon button drawn in someone's chosen color (the heart: favorite color;
// the RSVP ticket: second favorite color). A pattern counts as its main color.
//   light theme - the color itself, or a darker shade of a light color (so it shows on white);
//   dark theme  - the color itself, or a lighter shade of a dark color (so it shows on dark).
// Returns CSS variables named after `name`, e.g. { '--heart': .., '--heart-on-dark': .. },
// or {} when no color is picked yet (`unpicked` is the starting gray), so the button keeps its
// default (red hearts, orange tickets).
// The grays every profile starts with, before its colors are picked (see DataProvider.jsx).
export const UNPICKED_FAV_COLOR = '#d4d4d4'
export const UNPICKED_FAV_COLOR2 = '#ededed'

export function iconColorVars(name, color, unpicked) {
  if (!color || color === unpicked) return {}
  const { border } = shadesFor(color) // light colors darkened, dark colors as they are
  const onDark = isDark(color) ? mix(border, '#ffffff', 0.45) : baseColor(color)
  return { [`--${name}`]: border, [`--${name}-on-dark`]: onDark }
}

// ---------------------------------------------------------------------------
// PATTERNS: a favorite "color" can also be a pattern (plaid, polka dots, stars or stripes).
// It's saved like any color, as text: 'pattern:<style>:<base color>:<pattern color>', for
// example 'pattern:stars:#1e1b4b:#f5d90a' = yellow stars on navy.
//   - the BASE color is used anywhere a plain color is needed (borders, picking white or black
//     text, the calendar's shades);
//   - the PATTERN is drawn on top as a small repeating picture (an SVG "tile").
// ---------------------------------------------------------------------------

export const PATTERN_STYLES = ['plaid', 'dots', 'stars', 'stripes']

// Is this value a pattern (rather than a plain '#rrggbb' color)?
export function isPattern(value) {
  return typeof value === 'string' && value.startsWith('pattern:')
}

// { style, base, ink } for a pattern value, or null for a plain color.
export function parsePattern(value) {
  if (!isPattern(value)) return null
  const [, style, base, ink] = value.split(':')
  return { style, base, ink }
}

// The plain color to use for a value: the color itself, or a pattern's base color.
export function baseColor(value) {
  return parsePattern(value)?.base ?? value
}

// The drawing for one tile of each pattern (the tile repeats to fill the space). `ink` is the
// pattern color and `alpha` how see-through it is (1 = solid).
function tileSvg(style, ink, alpha) {
  const fill = `fill="${ink}" fill-opacity="${alpha}"`
  switch (style) {
    case 'plaid': // see-through bands crossing each other, plus thin lines between them
      return `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28">`
        + `<rect width="28" height="9" ${fill} opacity="0.55"/><rect width="9" height="28" ${fill} opacity="0.55"/>`
        + `<rect y="17" width="28" height="2" ${fill} opacity="0.5"/><rect x="17" width="2" height="28" ${fill} opacity="0.5"/></svg>`
    case 'dots': // two staggered dots per tile = an even polka-dot grid
      return `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20">`
        + `<circle cx="5" cy="5" r="3" ${fill}/><circle cx="15" cy="15" r="3" ${fill}/></svg>`
    case 'stars': // a five-pointed star, plus a smaller one off to the side
      return `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28">`
        + `<polygon points="9,2 11,7 16.5,7.2 12.2,10.6 13.7,16 9,12.9 4.3,16 5.8,10.6 1.5,7.2 7,7" ${fill}/>`
        + `<polygon points="21,15 22.3,18.2 25.8,18.3 23,20.5 24,24 21,22 18,24 19,20.5 16.2,18.3 19.7,18.2" ${fill}/></svg>`
    case 'stripes': // diagonal stripes (the three lines join up seamlessly across tiles)
      return `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16">`
        + `<path d="M-4 4 L4 -4 M0 16 L16 0 M12 20 L20 12" stroke="${ink}" stroke-opacity="${alpha}" stroke-width="4.5"/></svg>`
    default:
      return null
  }
}

// The CSS background-image for a pattern value ('none' for a plain color).
// `alpha` (optional) makes the pattern fainter, e.g. 0.2 on the calendar.
export function patternImage(value, alpha = 1) {
  const p = parsePattern(value)
  const svg = p && tileSvg(p.style, p.ink, alpha)
  return svg ? `url("data:image/svg+xml,${encodeURIComponent(svg)}")` : 'none'
}

// Style for filling an element with a value: its color, plus the pattern drawn on top.
// Use it as style={fillStyle(profile.favColor)}.
// For a pattern it also sets --fill-base (the base color), which the CSS uses to put a soft
// outline of that color around text, so words stay readable over busy patterns.
export function fillStyle(value) {
  return { backgroundColor: baseColor(value), backgroundImage: patternImage(value), '--fill-base': baseColor(value) }
}
