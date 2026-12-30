// ---------------------------------------------------------------------------
// NewItemFields: the fields for a brand-new band or venue (name, genre or tags, city,
// description, photos, contacts), one after another. Used by the "+ Add" boxes inside the Add
// Show form. The Add Band / Add Venue popups show the same fields with a left column of links
// instead (both get them from newItemSections.jsx, so they always ask for the same things).
//
//   const [item, setItem] = useState(emptyItem())
//   <NewItemFields kind="band" value={item} onChange={setItem} />
//   ...on submit: itemProblem(item) (a message, or '' if it's fine), then
//                 await itemRequestData('band', item)  -> the request's `data`
// (emptyItem, itemProblem and itemRequestData live in src/utils/newItem.js.)
// ---------------------------------------------------------------------------

import { Fragment } from 'react'
import { newItemSections } from './newItemSections'

// Props: `kind` ('band' | 'venue'), `value` (from emptyItem()), `onChange(newValue)`,
//        `autoFocusName` (true puts the cursor in Name when it appears).
function NewItemFields({ kind, value, onChange, autoFocusName = false }) {
  return newItemSections(kind, value, onChange, { autoFocusName })
    .map(({ id, content }) => <Fragment key={id}>{content}</Fragment>)
}

export default NewItemFields
