import { useState, useEffect, useRef } from 'react'
import { toDateTimeLocal } from '../utils/helpers'

export default function LeadModal({ open, title, initialData, onSave, onClose }) {
  const [form, setForm] = useState({
    name: '', phone: '', email: '', inquiryDate: '',
    leadStatus: '', inquiry: '', address: '',
    leadSource: '', propertyType: '', quoteAmount: '',
  })
  const [nameError, setNameError] = useState('')
  const [saving, setSaving] = useState(false)
  const nameRef = useRef(null)

  useEffect(() => {
    if (open) {
      setForm({
        name:         initialData?.name         || '',
        phone:        initialData?.phone        || '',
        email:        initialData?.email        || '',
        inquiryDate:  toDateTimeLocal(initialData?.inquiryDate),
        leadStatus:   initialData?.leadStatus   || '',
        inquiry:      initialData?.inquiry      || '',
        address:      initialData?.address      || '',
        leadSource:   initialData?.leadSource   || '',
        propertyType: initialData?.propertyType || '',
        quoteAmount:  initialData?.quoteAmount  != null ? String(initialData.quoteAmount) : '',
      })
      setNameError('')
      setSaving(false)
      setTimeout(() => nameRef.current?.focus(), 50)
    }
  }, [open, initialData])

  function set(field) {
    return e => setForm(prev => ({ ...prev, [field]: e.target.value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const name = form.name.trim()
    if (!name) {
      setNameError('Client name is required.')
      nameRef.current?.focus()
      return
    }
    setNameError('')
    setSaving(true)
    try {
      await onSave({ ...form, name })
    } catch {
      // parent handles toast notification
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      className={`modal-overlay${open ? ' open' : ''}`}
      onClick={e => { if (e.target === e.currentTarget) onClose() }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modalTitle"
    >
      <div className="modal modal-lead">
        <div className="modal-header">
          <h2 className="modal-title" id="modalTitle">{title}</h2>
          <button className="modal-close" onClick={onClose} aria-label="Close">
            <svg viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>

          {/* Client Name */}
          <div className="form-group">
            <label className="form-label" htmlFor="fieldName">Client Name *</label>
            <input
              ref={nameRef}
              className="form-input"
              type="text"
              id="fieldName"
              placeholder="e.g. John Smith"
              value={form.name}
              onChange={set('name')}
              autoComplete="off"
            />
            <span className="form-error">{nameError}</span>
          </div>

          {/* Phone + Email */}
          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="fieldPhone">Phone Number</label>
              <input className="form-input" type="text" id="fieldPhone" placeholder="e.g. 0412 345 678" value={form.phone} onChange={set('phone')} />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="fieldEmail">Email</label>
              <input className="form-input" type="email" id="fieldEmail" placeholder="e.g. john@email.com" value={form.email} onChange={set('email')} />
            </div>
          </div>

          {/* Inquiry Date + Lead Status */}
          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="fieldInquiryDate">Inquiry Date</label>
              <input className="form-input" type="datetime-local" id="fieldInquiryDate" value={form.inquiryDate} onChange={set('inquiryDate')} />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="fieldLeadStatus">Lead Status</label>
              <select className="form-select" id="fieldLeadStatus" value={form.leadStatus} onChange={set('leadStatus')}>
                <option value="">— Select —</option>
                <option value="New">New</option>
                <option value="Contacted">Contacted</option>
                <option value="Qualified">Qualified</option>
                <option value="Quoted">Quoted</option>
                <option value="Won">Won</option>
                <option value="Lost">Lost</option>
              </select>
            </div>
          </div>

          {/* Inquiry */}
          <div className="form-group">
            <label className="form-label" htmlFor="fieldInquiry">Inquiry</label>
            <textarea className="form-input form-textarea" id="fieldInquiry" placeholder="Client's inquiry or service request…" rows={3} value={form.inquiry} onChange={set('inquiry')} />
          </div>

          {/* Address */}
          <div className="form-group">
            <label className="form-label" htmlFor="fieldAddress">Address</label>
            <input className="form-input" type="text" id="fieldAddress" placeholder="e.g. 123 Main St, Sydney NSW" value={form.address} onChange={set('address')} />
          </div>

          {/* Lead Source */}
          <div className="form-group">
            <label className="form-label" htmlFor="fieldLeadSource">Lead Source</label>
            <input className="form-input" type="text" id="fieldLeadSource" placeholder="e.g. https://website.com.au or Google Ad" value={form.leadSource} onChange={set('leadSource')} />
          </div>

          {/* Property Type + Quote Amount */}
          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="fieldPropertyType">Property Type</label>
              <input className="form-input" type="text" id="fieldPropertyType" placeholder="e.g. Residential" value={form.propertyType} onChange={set('propertyType')} />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="fieldQuoteAmount">Quote Amount ($)</label>
              <input className="form-input" type="number" id="fieldQuoteAmount" placeholder="e.g. 250" step="0.01" min="0" value={form.quoteAmount} onChange={set('quoteAmount')} />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn-cancel" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-save" disabled={saving}>
              {saving ? 'Saving…' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
