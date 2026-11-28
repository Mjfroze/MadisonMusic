// The small "+ Add …" bubble button used under a list of dropdowns, e.g. "+ Add another band"
// on the Add Show form and "+ Add another social media" in Contacts.
// Props: `onClick`, and the button text as children.
function AddBubble({ onClick, children }) {
  return (
    <button type="button" className="add-bubble" onClick={onClick}>
      <svg viewBox="0 0 24 24" aria-hidden="true" className="add-bubble__icon">
        <circle cx="12" cy="12" r="11" fill="currentColor" />
        <path d="M12 7v10M7 12h10" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
      {children}
    </button>
  )
}

export default AddBubble
