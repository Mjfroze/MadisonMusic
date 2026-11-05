// The gray bar at the bottom of every page.
// The Help button and Contact link are placeholders and don't do anything yet.
function Footer() {
  return (
    <footer className="footer">
      <button type="button" className="footer__help" aria-label="Help">?</button>
      {/* preventDefault stops the link from jumping to the top of the page. */}
      <a href="#" onClick={(e) => e.preventDefault()}>Contact</a>
    </footer>
  )
}

export default Footer