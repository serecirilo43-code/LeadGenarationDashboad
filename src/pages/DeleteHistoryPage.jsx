import { useState } from 'react'
import { Link } from 'react-router-dom'
import TopBar from '../components/TopBar'
import Toast from '../components/Toast'
import { useToast } from '../hooks/useToast'
import { clientInitial, STATUS_CLASSES } from '../utils/helpers'
import { rowToFields } from '../api/airtable'

const AIRTABLE_TOKEN = import.meta.env.VITE_AIRTABLE_TOKEN
const BASE_ID        = import.meta.env.VITE_AIRTABLE_BASE_ID
const TABLE_ID       = import.meta.env.VITE_AIRTABLE_TABLE_ID
const API_URL        = `https://api.airtable.com/v0/${BASE_ID}/${TABLE_ID}`
const AT_HEADERS     = {
  Authorization: `Bearer ${AIRTABLE_TOKEN}`,
  'Content-Type': 'application/json',
}

export default function DeleteHistoryPage() {
  const [deletedRows, setDeletedRows] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('deletedRows') || '[]')
    } catch {
      return []
    }
  })
  const [recovering, setRecovering] = useState(null)
  const { toast, showToast } = useToast()

  function saveHistory(rows) {
    setDeletedRows(rows)
    localStorage.setItem('deletedRows', JSON.stringify(rows))
  }

  async function recoverItem(idx) {
    const row = deletedRows[idx]
    if (!row) return
    setRecovering(idx)
    try {
      const res = await fetch(API_URL, {
        method:  'POST',
        headers: AT_HEADERS,
        body:    JSON.stringify({ fields: rowToFields(row) }),
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      saveHistory(deletedRows.filter((_, i) => i !== idx))
      showToast(`"${row.name}" recovered to Airtable`)
    } catch (err) {
      console.error('Recover error:', err)
      showToast('Failed to recover — check console for details')
    } finally {
      setRecovering(null)
    }
  }

  function permanentDelete(idx) {
    const row = deletedRows[idx]
    saveHistory(deletedRows.filter((_, i) => i !== idx))
    showToast(`"${row.name}" permanently deleted from history`)
  }

  function clearAll() {
    if (!deletedRows.length) return
    if (confirm('Clear all delete history? This cannot be undone.')) {
      saveHistory([])
      showToast('History cleared')
    }
  }

  return (
    <>
      <TopBar>
        <Link to="/" className="back-link">
          <svg viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z" clipRule="evenodd" />
          </svg>
          Back to Leads
        </Link>
      </TopBar>

      <div className="body-layout">
        <main className="main">
          <section className="table-section">

            {/* ─── Toolbar ─── */}
            <div className="table-toolbar">
              <div className="breadcrumb">
                <span className="current">Delete History</span>
                <span className="history-count-badge">
                  {deletedRows.length} item{deletedRows.length !== 1 ? 's' : ''}
                </span>
              </div>
              <button className="btn-clear-all" onClick={clearAll}>
                <svg viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                Clear All
              </button>
            </div>

            {/* ─── Table ─── */}
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Client Name</th>
                    <th className="col-phone">Phone Number</th>
                    <th className="col-email-col">Email</th>
                    <th className="col-status">Lead Status</th>
                    <th className="col-deleted-at">Deleted At</th>
                    <th className="col-actions">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {deletedRows.map((row, idx) => (
                    <tr key={idx}>
                      <td>
                        <div className="client-cell">
                          <div className="client-av">{clientInitial(row.name)}</div>
                          <span className="client-name">{row.name || '—'}</span>
                        </div>
                      </td>
                      <td className="col-phone">
                        {row.phone
                          ? <a href={`tel:${row.phone}`} className="cell-link">{row.phone}</a>
                          : <span className="cell-muted">—</span>}
                      </td>
                      <td className="col-email-col">
                        {row.email
                          ? <a href={`mailto:${row.email}`} className="cell-link">{row.email}</a>
                          : <span className="cell-muted">—</span>}
                      </td>
                      <td className="col-status">
                        <span className={`lead-badge ${STATUS_CLASSES[row.leadStatus] || 'status-default'}`}>
                          {row.leadStatus || '—'}
                        </span>
                      </td>
                      <td className="col-deleted-at">
                        <span className="deleted-at-label">{row.deletedAt || '—'}</span>
                      </td>
                      <td className="col-actions">
                        <div className="row-actions">
                          <button
                            className="action-recover"
                            title="Recover to Airtable"
                            onClick={() => recoverItem(idx)}
                            disabled={recovering === idx}
                          >
                            <svg viewBox="0 0 20 20" fill="currentColor">
                              <path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clipRule="evenodd" />
                            </svg>
                          </button>
                          <button
                            className="action-delete"
                            title="Permanently delete"
                            onClick={() => permanentDelete(idx)}
                          >
                            <svg viewBox="0 0 20 20" fill="currentColor">
                              <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {deletedRows.length === 0 && (
                <div className="empty-state">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                  <p>No deleted leads in history.</p>
                </div>
              )}
            </div>

          </section>
        </main>
      </div>

      <Toast message={toast.message} visible={toast.visible} />
    </>
  )
}
