import { useState, useEffect } from 'react'

export default function DeleteConfirmModal({ open, name, onConfirm, onClose }) {
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    if (open) setDeleting(false)
  }, [open])

  async function handleConfirm() {
    setDeleting(true)
    try {
      await onConfirm()
    } catch {
      // parent handles toast notification
      setDeleting(false)
    }
  }

  return (
    <div
      className={`modal-overlay${open ? ' open' : ''}`}
      onClick={e => { if (e.target === e.currentTarget) onClose() }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirmTitle"
    >
      <div className="modal confirm-modal">
        <div className="confirm-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </div>
        <h3 className="confirm-title" id="confirmTitle">Delete Lead</h3>
        <p className="confirm-msg">
          Are you sure you want to delete &ldquo;{name}&rdquo;? It will be moved to Delete History.
        </p>
        <div className="modal-footer">
          <button type="button" className="btn-cancel" onClick={onClose}>Cancel</button>
          <button type="button" className="btn-delete" onClick={handleConfirm} disabled={deleting}>
            {deleting ? 'Deleting…' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  )
}
