// "Hide Save Count" and "Hide RSVP Count": two switches side by side, in the Add and Edit forms
// for shows, bands and venues. On = that count isn't shown next to the name (see
// CountBubbles.jsx). Only shows have RSVPs, so bands and venues get just the first switch.
// Props: `kind` ('show' | 'band' | 'venue'), `value` ({ hide_saves, hide_rsvps }, true/false,
//        the database column names), `onChange(newValue)`.
function HideCountsField({ kind, value, onChange }) {
  const toggle = (field, label) => (
    <label className="switch">
      <input type="checkbox" role="switch" checked={Boolean(value[field])}
        onChange={(e) => onChange({ ...value, [field]: e.target.checked })} />
      <span className="switch__track" aria-hidden="true"><span className="switch__thumb" /></span>
      <span className="switch__text">{label}</span>
    </label>
  )
  return (
    <div className="hide-counts">
      {toggle('hide_saves', 'Hide Save Count')}
      {kind === 'show' && toggle('hide_rsvps', 'Hide RSVP Count')}
    </div>
  )
}

export default HideCountsField
