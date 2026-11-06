// A dropdown for choosing an existing show, band or venue.
// Props: `label` ('Show', 'Band' or 'Venue'), `items` (the list), `nameOf` (item -> text),
// `value` (the chosen id) and `onChange` (called when the choice changes).
function ItemSelect({ label, items, nameOf, value, onChange }) {
  return (
    <label className="field">
      <span className="field__label">{label}</span>
      <select value={value} onChange={onChange} required>
        <option value="" disabled>Select a {label.toLowerCase()}…</option>
        {items.map((item) => (
          <option key={item.id} value={item.id}>{nameOf(item)}</option>
        ))}
      </select>
    </label>
  )
}

export default ItemSelect
