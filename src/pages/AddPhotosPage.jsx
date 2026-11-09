// ==================================================
// AddPhotosPage: the form for requesting a new photo for a show, band or venue.
// The photo is uploaded right away, but only replaces the item's image after
// an admin approves the request.
// ==================================================

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import FormShell from '../components/FormShell'
import ItemSelect from '../components/ItemSelect'
import ImageUpload from '../components/ImageUpload'
import { useEditableItems } from '../hooks/useEditableItems'
import { submitRequest, uploadPhoto } from '../lib/requests'

function AddPhotosPage({ kind }) {
  const navigate = useNavigate()
  const { label, items, nameOf } = useEditableItems(kind)
  const [id, setId] = useState('')
  const [image, setImage] = useState(null) // preview address
  const [imageFile, setImageFile] = useState(null) // the file to upload
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const url = await uploadPhoto(imageFile)
      await submitRequest({ kind, action: 'photo', targetId: id, data: { image: url } })
      alert('Thanks! Your photo was sent to the Madison Music team for review.')
      navigate(`/${kind}s/${id}`)
    } catch (err) {
      console.error(err)
      alert('Sorry, something went wrong. Please try again.')
      setSubmitting(false)
    }
  }

  return (
    <FormShell title={`Add ${label} Photos`} onSubmit={handleSubmit}
      submitLabel="Request Photo" submitDisabled={!imageFile || submitting}>
      <ItemSelect label={label} items={items} nameOf={nameOf} value={id}
        onChange={(e) => setId(e.target.value)} />
      <ImageUpload label="Photo" value={image}
        onChange={(url, file) => {
          setImage(url)
          setImageFile(file)
        }} />
    </FormShell>
  )
}

export default AddPhotosPage
