// ---------------------------------------------------------------------------
// city.js: a band's / venue's city.
//
// Cities are searched with Open-Meteo's free geocoding service (no account or key needed):
// https://open-meteo.com/en/docs/geocoding-api
// A picked city is saved in the `city` column (supabase/user_accounts.sql) as:
//   { name: 'Madison', state: 'Wisconsin', state_code: 'WI', country: 'United States',
//     country_code: 'US', latitude: 43.07, longitude: -89.4 }
// ---------------------------------------------------------------------------

// Two-letter codes for US states and Canadian provinces (the search gives full names).
const STATE_CODES = {
  Alabama: 'AL', Alaska: 'AK', Arizona: 'AZ', Arkansas: 'AR', California: 'CA', Colorado: 'CO',
  Connecticut: 'CT', Delaware: 'DE', 'District of Columbia': 'DC', 'Washington, D.C.': 'DC',
  Florida: 'FL', Georgia: 'GA', Hawaii: 'HI', Idaho: 'ID', Illinois: 'IL', Indiana: 'IN',
  Iowa: 'IA', Kansas: 'KS', Kentucky: 'KY', Louisiana: 'LA', Maine: 'ME', Maryland: 'MD',
  Massachusetts: 'MA', Michigan: 'MI', Minnesota: 'MN', Mississippi: 'MS', Missouri: 'MO',
  Montana: 'MT', Nebraska: 'NE', Nevada: 'NV', 'New Hampshire': 'NH', 'New Jersey': 'NJ',
  'New Mexico': 'NM', 'New York': 'NY', 'North Carolina': 'NC', 'North Dakota': 'ND', Ohio: 'OH',
  Oklahoma: 'OK', Oregon: 'OR', Pennsylvania: 'PA', 'Rhode Island': 'RI', 'South Carolina': 'SC',
  'South Dakota': 'SD', Tennessee: 'TN', Texas: 'TX', Utah: 'UT', Vermont: 'VT', Virginia: 'VA',
  Washington: 'WA', 'West Virginia': 'WV', Wisconsin: 'WI', Wyoming: 'WY', 'Puerto Rico': 'PR',
  Alberta: 'AB', 'British Columbia': 'BC', Manitoba: 'MB', 'New Brunswick': 'NB',
  'Newfoundland and Labrador': 'NL', 'Nova Scotia': 'NS', Ontario: 'ON', 'Prince Edward Island': 'PE',
  Quebec: 'QC', Saskatchewan: 'SK', 'Northwest Territories': 'NT', Nunavut: 'NU', Yukon: 'YT',
}

// Searches for cities matching what was typed. Returns up to 8 cities (shape above), or [].
// `signal` lets a newer search cancel an older one that's still loading.
export async function searchCities(text, signal) {
  const name = text.trim()
  if (name.length < 2) return []
  const url = `https://geocoding-api.open-meteo.com/v1/search?count=8&language=en&format=json&name=${encodeURIComponent(name)}`
  const res = await fetch(url, { signal })
  if (!res.ok) throw new Error('City search isn’t working right now.')
  const { results = [] } = await res.json()
  return results.map((r) => ({
    name: r.name,
    state: r.admin1 ?? '',
    state_code: STATE_CODES[r.admin1] ?? '',
    country: r.country ?? '',
    country_code: r.country_code ?? '',
    latitude: r.latitude,
    longitude: r.longitude,
  }))
}

// "Madison, Wisconsin, United States": how a city appears in the search results.
export function cityLong(city) {
  return [city.name, city.state, city.country].filter(Boolean).join(', ')
}

// "Madison, WI": how a city appears on a band's / venue's page. Places with no state code
// (outside the US and Canada) show their state or region name, or else the country.
export function cityShort(city) {
  if (!city?.name) return ''
  return `${city.name}, ${city.state_code || city.state || city.country_code || city.country}`
}
