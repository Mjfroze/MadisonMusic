// The Madison Music team: shown in the Contact popup, and used on the admin page to show
// who approved or denied a request (matched by email).
export const TEAM = [
  { name: 'Mitchell Froze', email: 'mjfroze@wisc.edu' },
  { name: 'Oscar Cheng', email: 'ohcheng@wisc.edu' },
]

// A person's name from their email: the team member's name if it's one of them, otherwise
// the part of the email before the "@".
export function nameForEmail(email) {
  if (!email) return null
  const member = TEAM.find((m) => m.email.toLowerCase() === email.toLowerCase())
  return member ? member.name : email.split('@')[0]
}
