// Checks used by the Create Account page (LoginPage.jsx).

// Some characters, then "@", then some characters, then ".", then some characters
// (no spaces anywhere), like name@example.com.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function isValidEmail(email) {
  return EMAIL_PATTERN.test(email.trim())
}

// The password rules, each with the message shown when it's broken.
const PASSWORD_RULES = [
  [(pw) => pw.length >= 7, 'be at least 7 characters long'],
  [(pw) => /[A-Z]/.test(pw), 'include an uppercase letter'],
  [(pw) => /[a-z]/.test(pw), 'include a lowercase letter'],
  [(pw) => /[0-9]/.test(pw), 'include a number'],
  [(pw) => /[^A-Za-z0-9\s]/.test(pw), 'include a symbol (like ! @ # $ %)'],
]

// The rules a password breaks, as a list of messages ([] when it's fine).
export function passwordProblems(password) {
  return PASSWORD_RULES.filter(([passes]) => !passes(password)).map(([, message]) => message)
}
