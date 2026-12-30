import PhotoManager from './PhotoManager'
import ContactField from './ContactField'
import CityPicker from './CityPicker'
import HideCountsField from './HideCountsField'

// The fields for a brand-new band or venue, split into titled sections:
// [{ id, label, content, single }]. SectionedForm lays them out with the left column of links
// (the Add Band / Add Venue popups); NewItemFields shows them one after another (the "+ Add"
// boxes in the Add Show form).
//   kind          'band' | 'venue'
//   value         from emptyItem() (src/utils/newItem.js)
//   onChange      called with the whole updated value
//   autoFocusName true puts the cursor in Name when it appears
export function newItemSections(kind, value, onChange, { autoFocusName = false } = {}) {
  const set = (field) => (e) => onChange({ ...value, [field]: e.target.value })
  const Kind = kind === 'band' ? 'Band' : 'Venue'
  return [
    {
      id: 'name', label: 'Name', single: true,
      content: (
        <label className="field">
          <span className="field__label">{Kind} name</span>
          <input value={value.name} onChange={set('name')} placeholder="Add name… (required)" required
            autoFocus={autoFocusName} />
        </label>
      ),
    },
    kind === 'band' ? {
      id: 'genre', label: 'Genre', single: true,
      content: (
        <label className="field">
          <span className="field__label">Genre</span>
          <input value={value.genre} onChange={set('genre')} placeholder="e.g. Punk (optional)" />
        </label>
      ),
    } : {
      id: 'tags', label: 'Tags', single: true,
      content: (
        <label className="field">
          <span className="field__label">Tags</span>
          <input value={value.tags} onChange={set('tags')} placeholder="e.g. Cozy, Food available (optional)" />
        </label>
      ),
    },
    {
      id: 'city', label: 'City', single: true,
      content: <CityPicker value={value.city} onChange={(city) => onChange({ ...value, city })} />,
    },
    {
      id: 'description', label: 'Description', single: true,
      content: (
        <label className="field">
          <span className="field__label">Description</span>
          <textarea value={value.description} onChange={set('description')} placeholder="Add description…" />
        </label>
      ),
    },
    {
      id: 'photos', label: 'Pictures',
      content: (
        <PhotoManager label={`${Kind} photos (optional)`} photos={value.photos}
          onChange={(photos) => onChange({ ...value, photos })} />
      ),
    },
    {
      id: 'contacts', label: 'Contacts', single: true,
      content: <ContactField value={value.contacts} onChange={(contacts) => onChange({ ...value, contacts })} />,
    },
    {
      id: 'counts', label: 'Privacy',
      content: <HideCountsField kind={kind} value={value} onChange={(next) => onChange({ ...value, hide_saves: next.hide_saves })} />,
    },
  ]
}
