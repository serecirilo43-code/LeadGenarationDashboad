import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import TopBar from '../components/TopBar'
import LeadModal from '../components/LeadModal'
import DeleteConfirmModal from '../components/DeleteConfirmModal'
import Pagination from '../components/Pagination'
import Toast from '../components/Toast'
import { fetchAllRecords, apiCreate, apiUpdate, apiDelete, airtableToRow } from '../api/airtable'
import { formatDateShort, truncate, clientInitial, STATUS_CLASSES } from '../utils/helpers'
import { useToast } from '../hooks/useToast'

const PAGE_SIZE = 10

export default function Dashboard() {
  const [rows, setRows]               = useState([])
  const [loading, setLoading]         = useState(true)
  const [error, setError]             = useState(false)
  const [search, setSearch]           = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [modalOpen, setModalOpen]     = useState(false)
  const [editingId, setEditingId]     = useState(null)
  const [editingData, setEditingData] = useState(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [deleteTargetId, setDeleteTargetId] = useState(null)
  const { toast, showToast } = useToast()

  useEffect(() => {
    loadData()
    const handler = e => {
      if (e.key === 'Escape') {
        setModalOpen(false)
        setConfirmOpen(false)
      }
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [])

  async function loadData() {
    setLoading(true)
    setError(false)
    try {
      const records = await fetchAllRecords()
      setRows(records.map(airtableToRow))
    } catch (err) {
      console.error('Airtable load error:', err)
      setError(true)
    } finally {
      setLoading(false)
    }
  }

  // ─── Filtering + Pagination ───────────────────────────────────
  const filteredRows = search.trim()
    ? rows.filter(r => r.name.toLowerCase().includes(search.trim().toLowerCase()))
    : rows

  const totalPages = Math.ceil(filteredRows.length / PAGE_SIZE) || 1
  const safePage   = Math.min(currentPage, totalPages)
  const pageRows   = filteredRows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  function handleSearch(val) {
    setSearch(val)
    setCurrentPage(1)
  }

  // ─── Modal Handlers ───────────────────────────────────────────
  function openAddModal() {
    setEditingId(null)
    setEditingData(null)
    setModalOpen(true)
  }

  function openEditModal(id) {
    const row = rows.find(r => r.id === id)
    if (!row) return
    setEditingId(id)
    setEditingData(row)
    setModalOpen(true)
  }

  function openDeleteConfirm(id) {
    setDeleteTargetId(id)
    setConfirmOpen(true)
  }

  // ─── Save (Create / Update) ───────────────────────────────────
  async function handleSave(entry) {
    try {
      if (editingId !== null) {
        const record = await apiUpdate(editingId, entry)
        setRows(prev => prev.map(r => r.id === editingId ? airtableToRow(record) : r))
        showToast('Lead updated successfully')
      } else {
        const record = await apiCreate(entry)
        const newRow = airtableToRow(record)
        setRows(prev => {
          const next = [...prev, newRow]
          const filtered = search.trim()
            ? next.filter(r => r.name.toLowerCase().includes(search.trim().toLowerCase()))
            : next
          setCurrentPage(Math.ceil(filtered.length / PAGE_SIZE) || 1)
          return next
        })
        showToast('Lead added successfully')
      }
      setModalOpen(false)
    } catch (err) {
      console.error('Save error:', err)
      showToast('Failed to save — check console for details')
      throw err
    }
  }

  // ─── Delete ───────────────────────────────────────────────────
  async function handleDelete() {
    if (!deleteTargetId) return
    const deletedRow = rows.find(r => r.id === deleteTargetId)
    try {
      await apiDelete(deleteTargetId)
      if (deletedRow) {
        const history = JSON.parse(localStorage.getItem('deletedRows') || '[]')
        history.unshift({ ...deletedRow, deletedAt: new Date().toLocaleString() })
        localStorage.setItem('deletedRows', JSON.stringify(history))
      }
      setRows(prev => prev.filter(r => r.id !== deleteTargetId))
      showToast('Lead moved to Delete History')
      setConfirmOpen(false)
      setDeleteTargetId(null)
    } catch (err) {
      console.error('Delete error:', err)
      showToast('Failed to delete — check console for details')
      throw err
    }
  }

  const deleteTarget = rows.find(r => r.id === deleteTargetId)

  return (
    <>
      <TopBar />

      <div className="body-layout">
        <main className="main">
          <section className="table-section">

            {/* ─── Toolbar ─── */}
            <div className="table-toolbar">
              <div className="breadcrumb">
                <span className="current">Leads</span>
              </div>

              <div className="search-wrap">
                <svg viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
                </svg>
                <input
                  type="text"
                  placeholder="Search by client name…"
                  value={search}
                  onChange={e => handleSearch(e.target.value)}
                />
              </div>

              <button className="add-btn" onClick={openAddModal}>
                <svg viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
                </svg>
                Add New Lead
              </button>

              <Link to="/delete-history" className="History-delete">
                <svg viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                Delete History
              </Link>
            </div>

            {/* ─── Table ─── */}
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Client Name</th>
                    <th className="col-phone">Phone Number</th>
                    <th className="col-email-col">Email</th>
                    <th className="col-date">Inquiry Date</th>
                    <th className="col-status">Lead Status</th>
                    <th className="col-source">Lead Source</th>
                    <th className="col-actions">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={7} className="status-cell">
                        <div className="loading-dots">
                          <span /><span /><span />
                        </div>
                        Loading leads from Airtable…
                      </td>
                    </tr>
                  ) : error ? (
                    <tr>
                      <td colSpan={7} className="status-cell error-cell">
                        ⚠ Failed to load leads. Check your Airtable token and refresh the page.
                      </td>
                    </tr>
                  ) : pageRows.map(r => (
                    <tr key={r.id}>
                      <td>
                        <div className="client-cell">
                          <div className="client-av">{clientInitial(r.name)}</div>
                          <span className="client-name">{r.name || '—'}</span>
                        </div>
                      </td>
                      <td className="col-phone">
                        {r.phone
                          ? <a href={`tel:${r.phone}`} className="cell-link">{r.phone}</a>
                          : <span className="cell-muted">—</span>}
                      </td>
                      <td className="col-email-col">
                        {r.email
                          ? <a href={`mailto:${r.email}`} className="cell-link">{r.email}</a>
                          : <span className="cell-muted">—</span>}
                      </td>
                      <td className="col-date">
                        <span className="date-label">{formatDateShort(r.inquiryDate)}</span>
                      </td>
                      <td className="col-status">
                        <span className={`lead-badge ${STATUS_CLASSES[r.leadStatus] || 'status-default'}`}>
                          {r.leadStatus || '—'}
                        </span>
                      </td>
                      <td className="col-source">
                        <span className="source-text">{truncate(r.leadSource, 30)}</span>
                      </td>
                      <td className="col-actions">
                        <div className="row-actions">
                          <button className="action-edit" title="Edit" onClick={() => openEditModal(r.id)}>
                            <svg viewBox="0 0 20 20" fill="currentColor">
                              <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                            </svg>
                          </button>
                          <button className="action-delete" title="Delete" onClick={() => openDeleteConfirm(r.id)}>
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

              {!loading && !error && filteredRows.length === 0 && (
                <div className="empty-state">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 15.803M10.5 7.5v6m3-3h-6" />
                  </svg>
                  <p>No leads found for your search.</p>
                </div>
              )}
            </div>

            {/* ─── Pagination ─── */}
            {!loading && !error && filteredRows.length > PAGE_SIZE && (
              <Pagination
                currentPage={safePage}
                totalPages={totalPages}
                totalItems={filteredRows.length}
                pageSize={PAGE_SIZE}
                onPageChange={setCurrentPage}
              />
            )}

          </section>
        </main>
      </div>

      {/* ─── Modals ─── */}
      <LeadModal
        open={modalOpen}
        title={editingId ? 'Edit Lead' : 'Add New Lead'}
        initialData={editingData}
        onSave={handleSave}
        onClose={() => setModalOpen(false)}
      />

      <DeleteConfirmModal
        open={confirmOpen}
        name={deleteTarget?.name || ''}
        onConfirm={handleDelete}
        onClose={() => { setConfirmOpen(false); setDeleteTargetId(null) }}
      />

      <Toast message={toast.message} visible={toast.visible} />
    </>
  )
}
