// The types of contact the user can choose from.
const CONTACT_TYPES = ['Instagram', 'TikTok', 'X', 'Facebook', 'Website', 'Email']

// A dropdown (type of contact) plus a text box (the handle or link).
// Props: `value` is an object like { type: 'Instagram', handle: '@name' };
// `onChange` is called with the updated object whenever either part changes.
function ContactField({ value, onChange }) {
  return (
    <div className="field">
      <span className="field__label">Contacts</span>
      <div className="contact-field">
        {/* `{ ...value, type: ... }` copies the object and replaces just one part. */}
        <select aria-label="Contact type" value={value.type} onChange={(e) => onChange({ ...value, type: e.target.value })}>
          {CONTACT_TYPES.map((t) => <option key={t}>{t}</option>)}
        </select>
        <input
          aria-label="Contact handle or link"
          placeholder="Add contact… (optional)"
          value={value.handle}
          onChange={(e) => onChange({ ...value, handle: e.target.value })}
        />
      </div>
    </div>
  )
}

export default ContactField
