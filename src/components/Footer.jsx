function Footer() {
  return (
    <footer className="footer">
      <button type="button" className="footer__help" aria-label="Help">?</button>
      <a href="#" onClick={(e) => e.preventDefault()}>Contact</a>
    </footer>
  )
}

export default Footer