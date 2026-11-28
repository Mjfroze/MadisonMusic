// showToast: shows a short message floating at the bottom of the screen for a moment, like
// "♥ Saved to My Music". The one <ToastHost /> (in Layout.jsx) draws it. Keeping the message
// there, not in whatever asked for it, means it stays visible even if that part of the page
// disappears (e.g. un-saving a card on My Music removes the card).
// `tone`: 'saved' adds a red heart, 'success' is green, 'error' is red; otherwise dark gray.

let listener = null

export function showToast(text, tone = '') {
  listener?.({ text, tone, id: Date.now() })
}

// Used by ToastHost to say "send messages to me" (or null when it leaves the page).
export function setToastListener(fn) {
  listener = fn
}
