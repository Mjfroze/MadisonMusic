// ==================================================
// AddPhotosPage: the form for adding a photo to an existing show, band or venue.
// App.jsx draws it with kind="show", kind="band" or kind="venue".
// For now each item has ONE image, so this replaces it.
// ==================================================

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import FormShell from '../components/FormShell'
import ItemSelect from '../components/ItemSelect'
import ImageUpload from '../components/ImageUpload'
import { useEditableItems } from '../hooks/useEditableItems'

function AddPhotosPage({ kind }) {
  const navigate = useNavigate()

  const { label, items, nameOf, update } = useEditableItems(kind)
  const [id, setId] = useState('')
  const [image, setImage] = useState(null)

  const handleSubmit = (e) => {
    e.preventDefault()
    // TODO: send as a request for review instead of changing straight away
    update(id, { image })
    navigate(`/${kind}s/${id}`)
  }

  return (
    // The submit button stays disabled until an image has been chosen.
    <FormShell title={`Add ${label} Photos`} onSubmit={handleSubmit}
      submitLabel="Request Photo" submitDisabled={!image}>
      <ItemSelect label={label} items={items} nameOf={nameOf} value={id}
        onChange={(e) => setId(e.target.value)} />
      <ImageUpload label="Photo" value={image} onChange={setImage} />
    </FormShell>
  )
}

export default AddPhotosPage
