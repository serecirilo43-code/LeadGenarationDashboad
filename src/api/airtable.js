const AIRTABLE_TOKEN = import.meta.env.VITE_AIRTABLE_TOKEN
const BASE_ID        = import.meta.env.VITE_AIRTABLE_BASE_ID
const TABLE_ID       = import.meta.env.VITE_AIRTABLE_TABLE_ID
const VIEW_ID        = import.meta.env.VITE_AIRTABLE_VIEW_ID
const API_URL        = `https://api.airtable.com/v0/${BASE_ID}/${TABLE_ID}`
const AT_HEADERS     = {
  Authorization: `Bearer ${AIRTABLE_TOKEN}`,
  'Content-Type': 'application/json',
}

// ─── FIELD MAPPING ────────────────────────────────────────────
// Note: 'Adress' is intentionally misspelled to match the Airtable column
export function airtableToRow(record) {
  const f = record.fields
  return {
    id:              record.id,
    name:            f['Client Name']           || '',
    phone:           f['Phone Number']          || '',
    email:           f['Email']                 || '',
    inquiry:         f['Inquiry']               || '',
    inquiryDate:     f['Inquiry Date']          || '',
    address:         f['Adress']                || '',   // intentional misspelling
    leadSource:      f['Lead Source']           || '',
    callRecording:   f['Call Recording']        || '',
    callerId:        f['Caller ID']             || '',
    callTime:        f['Call Time']             || '',
    callDuration:    f['Call Duration']         || '',
    leadStatus:      f['Lead Status']           || '',
    serviceAddress:  f['Service Address']       || '',
    propertyType:    f['Property Type']         || '',
    quoteAmount:     f['Quote Amount']    != null ? f['Quote Amount']          : '',
    finalInvoice:    f['Final Invoice Amount'] != null ? f['Final Invoice Amount'] : '',
    propertyDetails: f['Property Details']      || '',
  }
}

export function rowToFields(entry) {
  const fields = {}
  if (entry.name)            fields['Client Name']       = entry.name
  if (entry.phone)           fields['Phone Number']      = entry.phone
  if (entry.email)           fields['Email']             = entry.email
  if (entry.inquiry)         fields['Inquiry']           = entry.inquiry
  if (entry.inquiryDate)     fields['Inquiry Date']      = entry.inquiryDate
  if (entry.address)         fields['Adress']            = entry.address  // intentional misspelling
  if (entry.leadSource)      fields['Lead Source']       = entry.leadSource
  if (entry.leadStatus)      fields['Lead Status']       = entry.leadStatus
  if (entry.propertyType)    fields['Property Type']     = entry.propertyType
  if (entry.quoteAmount !== '' && entry.quoteAmount != null)
                             fields['Quote Amount']      = parseFloat(entry.quoteAmount) || 0
  if (entry.propertyDetails) fields['Property Details'] = entry.propertyDetails
  return fields
}

// ─── AIRTABLE API ──────────────────────────────────────────────
export async function fetchAllRecords() {
  let all = []
  let offset = null
  do {
    const url = new URL(API_URL)
    url.searchParams.set('view', VIEW_ID)
    if (offset) url.searchParams.set('offset', offset)
    const res = await fetch(url.toString(), { headers: AT_HEADERS })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = await res.json()
    all = all.concat(data.records || [])
    offset = data.offset || null
  } while (offset)
  return all
}

export async function apiCreate(entry) {
  const res = await fetch(API_URL, {
    method:  'POST',
    headers: AT_HEADERS,
    body:    JSON.stringify({ fields: rowToFields(entry) }),
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}

export async function apiUpdate(id, entry) {
  const res = await fetch(`${API_URL}/${id}`, {
    method:  'PATCH',
    headers: AT_HEADERS,
    body:    JSON.stringify({ fields: rowToFields(entry) }),
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}

export async function apiDelete(id) {
  const res = await fetch(`${API_URL}/${id}`, {
    method:  'DELETE',
    headers: AT_HEADERS,
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}
