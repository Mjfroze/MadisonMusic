import { useId } from 'react'

// The "Ticket price" box used by the New Show and Update Show Info forms.
// It only accepts a number: digits plus at most one decimal point and two decimal places
// (10, 10.5, 12.99). Anything else typed or pasted is dropped as you type. A "$" is shown
// inside the box, and phones open a number keypad. Enter 0 for a free show.
// When saved, formatPrice (utils/price.js) turns '10' into '$10' and '0' into 'Free'.
//
// Props: `value` (the text so far), `onChange` (called with the cleaned-up text),
// `placeholder`.

// Keeps only digits and the first ".", with at most two digits after it.
//   'abc12.345' -> '12.34'     '$15' -> '15'     '1.2.3' -> '1.23'
function cleanPrice(text) {
  const digitsAndDots = text.replace(/[^\d.]/g, '')
  const [whole, ...rest] = digitsAndDots.split('.')
  if (rest.length === 0) return whole
  return `${whole}.${rest.join('').slice(0, 2)}`
}

function PriceInput({ value, onChange, placeholder = '0 for free (optional)' }) {
  const hintId = useId() // links the hint to the box, so screen readers read it too
  return (
    <label className="field">
      <span className="field__label">Ticket price</span>
      <span className="price-input">
        <span className="price-input__symbol" aria-hidden="true">$</span>
        <input
          inputMode="decimal"
          value={value}
          onChange={(e) => onChange(cleanPrice(e.target.value))}
          placeholder={placeholder}
          aria-describedby={hintId}
        />
      </span>
      <span id={hintId} className="field__hint">Numbers only. Enter 0 if the show is free.</span>
    </label>
  )
}

export default PriceInput
