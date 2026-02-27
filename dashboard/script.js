
// ═══════════════════════════════════════════════════════════
//  AIRTABLE CONFIG  — replace YOUR_PAT_HERE with your token
// ═══════════════════════════════════════════════════════════
const AIRTABLE_TOKEN = 'YOUR_PAT_HERE';
const BASE_ID        = 'appNc7dQkFIq0dFFM';
const TABLE_ID       = 'tblS1keAU26CH08KJ';
const VIEW_ID        = 'viw9v49jf0Q2WZOaU';
const API_URL        = `https://api.airtable.com/v0/${BASE_ID}/${TABLE_ID}`;
const AT_HEADERS     = {
  'Authorization': `Bearer ${AIRTABLE_TOKEN}`,
  'Content-Type': 'application/json'
};

// ─── FIELD MAPPING (Airtable field names → internal) ────────────────
// Note: 'Adress' is intentionally misspelled to match the Airtable column
function airtableToRow(record) {
  const f = record.fields;
  return {
    id:              record.id,
    name:            f['Client Name']           || '',
    phone:           f['Phone Number']          || '',
    email:           f['Email']                 || '',
    inquiry:         f['Inquiry']               || '',
    inquiryDate:     f['Inquiry Date']          || '',
    address:         f['Adress']                || '',   // misspelled in Airtable
    leadSource:      f['Lead Source']           || '',
    callRecording:   f['Call Recording']        || '',
    callerId:        f['Caller ID']             || '',
    callTime:        f['Call Time']             || '',
    callDuration:    f['Call Duration']         || '',
    leadStatus:      f['Lead Status']           || '',
    serviceAddress:  f['Service Address']       || '',
    propertyType:    f['Property Type']         || '',
    quoteAmount:     f['Quote Amount']          != null ? f['Quote Amount'] : '',
    finalInvoice:    f['Final Invoice Amount']  != null ? f['Final Invoice Amount'] : '',
    propertyDetails: f['Property Details']      || '',
  };
}

// Internal row → Airtable fields object (for create/update)
function rowToFields(entry) {
  const fields = {};
  if (entry.name)            fields['Client Name']         = entry.name;
  if (entry.phone)           fields['Phone Number']        = entry.phone;
  if (entry.email)           fields['Email']               = entry.email;
  if (entry.inquiry)         fields['Inquiry']             = entry.inquiry;
  if (entry.inquiryDate)     fields['Inquiry Date']        = entry.inquiryDate;
  if (entry.address)         fields['Adress']              = entry.address;
  if (entry.leadSource)      fields['Lead Source']         = entry.leadSource;
  if (entry.leadStatus)      fields['Lead Status']         = entry.leadStatus;
  if (entry.propertyType)    fields['Property Type']       = entry.propertyType;
  if (entry.quoteAmount !== '' && entry.quoteAmount != null)
                             fields['Quote Amount']        = parseFloat(entry.quoteAmount) || 0;
  if (entry.propertyDetails) fields['Property Details']   = entry.propertyDetails;
  return fields;
}

// ─── AIRTABLE API ─────────────────────────────────────────────────────
async function fetchAllRecords() {
  let all = [], offset = null;
  do {
    const url = new URL(API_URL);
    url.searchParams.set('view', VIEW_ID);
    if (offset) url.searchParams.set('offset', offset);
    const res = await fetch(url.toString(), { headers: AT_HEADERS });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    all = all.concat(data.records || []);
    offset = data.offset || null;
  } while (offset);
  return all;
}

async function apiCreate(entry) {
  const res = await fetch(API_URL, {
    method:  'POST',
    headers: AT_HEADERS,
    body:    JSON.stringify({ fields: rowToFields(entry) })
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function apiUpdate(id, entry) {
  const res = await fetch(`${API_URL}/${id}`, {
    method:  'PATCH',
    headers: AT_HEADERS,
    body:    JSON.stringify({ fields: rowToFields(entry) })
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function apiDelete(id) {
  const res = await fetch(`${API_URL}/${id}`, {
    method:  'DELETE',
    headers: AT_HEADERS
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

// ─── LOAD DATA ────────────────────────────────────────────────────────
let rows = [];

async function loadData() {
  showTableLoading();
  try {
    const records = await fetchAllRecords();
    rows = records.map(airtableToRow);
    renderTable();
  } catch (err) {
    console.error('Airtable load error:', err);
    showTableError();
  }
}

function showTableLoading() {
  document.getElementById('tableBody').innerHTML =
    `<tr><td colspan="7" class="status-cell">
       <div class="loading-dots"><span></span><span></span><span></span></div>
       Loading leads from Airtable…
     </td></tr>`;
  document.getElementById('emptyState').style.display = 'none';
  document.getElementById('paginationBar').style.display = 'none';
}

function showTableError() {
  document.getElementById('tableBody').innerHTML =
    `<tr><td colspan="7" class="status-cell error-cell">
       ⚠ Failed to load leads. Check your Airtable token and refresh the page.
     </td></tr>`;
}

// ─── PAGINATION STATE ────────────────────────────────────────────────
const PAGE_SIZE = 10;
let currentPage = 1;

// ─── HELPERS ─────────────────────────────────────────────────────────
function esc(s) {
  return String(s)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;')
    .replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function formatDateShort(str) {
  if (!str) return '—';
  try {
    const d = new Date(str);
    if (isNaN(d.getTime())) return str;
    return d.toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch { return str; }
}

function toDateTimeLocal(str) {
  if (!str) return '';
  try {
    const d = new Date(str);
    if (isNaN(d.getTime())) return '';
    const offset = d.getTimezoneOffset();
    const local  = new Date(d.getTime() - offset * 60000);
    return local.toISOString().substring(0, 16);
  } catch { return ''; }
}

function truncate(str, max) {
  if (!str) return '—';
  max = max || 35;
  return str.length > max ? str.substring(0, max) + '…' : str;
}

function statusBadge(status) {
  if (!status) return '<span class="lead-badge status-default">—</span>';
  const map = {
    'New':       'status-new',
    'Contacted': 'status-contacted',
    'Qualified': 'status-qualified',
    'Quoted':    'status-quoted',
    'Won':       'status-won',
    'Lost':      'status-lost',
  };
  return `<span class="lead-badge ${map[status] || 'status-default'}">${esc(status)}</span>`;
}

function clientInitial(name) {
  return (name || '?').trim()[0].toUpperCase();
}

function pageNumbers(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  if (current <= 4) return [1,2,3,4,5,'…',total];
  if (current >= total-3) return [1,'…',total-4,total-3,total-2,total-1,total];
  return [1,'…',current-1,current,current+1,'…',total];
}

// ─── RENDER TABLE ─────────────────────────────────────────────────────
function renderTable(filter) {
  const q = (filter || '').trim().toLowerCase();
  const filtered = q ? rows.filter(r => r.name.toLowerCase().includes(q)) : rows;

  const tbody  = document.getElementById('tableBody');
  const empty  = document.getElementById('emptyState');
  const pagBar = document.getElementById('paginationBar');

  if (!filtered.length) {
    tbody.innerHTML = '';
    empty.style.display = 'flex';
    pagBar.style.display = 'none';
    return;
  }
  empty.style.display = 'none';

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  if (currentPage > totalPages) currentPage = totalPages;

  const start    = (currentPage - 1) * PAGE_SIZE;
  const pageRows = filtered.slice(start, start + PAGE_SIZE);

  tbody.innerHTML = pageRows.map(r => `
    <tr>
      <td>
        <div class="client-cell">
          <div class="client-av">${clientInitial(r.name)}</div>
          <span class="client-name">${esc(r.name || '—')}</span>
        </div>
      </td>
      <td class="col-phone">
        ${r.phone
          ? `<a href="tel:${esc(r.phone)}" class="cell-link">${esc(r.phone)}</a>`
          : '<span class="cell-muted">—</span>'}
      </td>
      <td class="col-email-col">
        ${r.email
          ? `<a href="mailto:${esc(r.email)}" class="cell-link">${esc(r.email)}</a>`
          : '<span class="cell-muted">—</span>'}
      </td>
      <td class="col-date">
        <span class="date-label">${formatDateShort(r.inquiryDate)}</span>
      </td>
      <td class="col-status">${statusBadge(r.leadStatus)}</td>
      <td class="col-source">
        <span class="source-text">${truncate(r.leadSource, 30)}</span>
      </td>
      <td class="col-actions">
        <div class="row-actions">
          <button class="action-edit" title="Edit" onclick="openEdit('${r.id}')">
            <svg viewBox="0 0 20 20" fill="currentColor"><path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z"/></svg>
          </button>
          <button class="action-delete" title="Delete" onclick="openDelete('${r.id}')">
            <svg viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clip-rule="evenodd"/></svg>
          </button>
        </div>
      </td>
    </tr>`
  ).join('');

  pagBar.style.display = totalPages > 1 ? 'flex' : 'none';

  const from = start + 1;
  const to   = Math.min(start + PAGE_SIZE, filtered.length);
  document.getElementById('pageInfo').textContent =
    `Showing ${from}–${to} of ${filtered.length} lead${filtered.length !== 1 ? 's' : ''}`;

  const nums = pageNumbers(currentPage, totalPages);
  document.getElementById('pageBtns').innerHTML =
    `<button class="page-btn page-nav" onclick="goToPage(${currentPage - 1})" ${currentPage === 1 ? 'disabled' : ''} aria-label="Previous">
       <svg viewBox="0 0 20 20" fill="currentColor" width="14" height="14"><path fill-rule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clip-rule="evenodd"/></svg>
     </button>` +
    nums.map(n => n === '…'
      ? `<span class="page-dots">…</span>`
      : `<button class="page-btn ${n===currentPage?'active':''}" onclick="goToPage(${n})">${n}</button>`
    ).join('') +
    `<button class="page-btn page-nav" onclick="goToPage(${currentPage + 1})" ${currentPage === totalPages ? 'disabled' : ''} aria-label="Next">
       <svg viewBox="0 0 20 20" fill="currentColor" width="14" height="14"><path fill-rule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clip-rule="evenodd"/></svg>
     </button>`;
}

// ─── PAGE NAVIGATION ──────────────────────────────────────────────────
function goToPage(n) {
  const q = document.getElementById('globalSearch').value;
  const filtered = q.trim()
    ? rows.filter(r => r.name.toLowerCase().includes(q.trim().toLowerCase()))
    : rows;
  const total = Math.ceil(filtered.length / PAGE_SIZE);
  if (n < 1 || n > total) return;
  currentPage = n;
  renderTable(q);
}

// ─── MODAL / ADD / EDIT ────────────────────────────────────────────────
let editingId = null;

function openModal(title, data) {
  data = data || {};
  document.getElementById('modalTitle').textContent    = title;
  document.getElementById('fieldName').value           = data.name           || '';
  document.getElementById('fieldPhone').value          = data.phone          || '';
  document.getElementById('fieldEmail').value          = data.email          || '';
  document.getElementById('fieldInquiryDate').value    = toDateTimeLocal(data.inquiryDate);
  document.getElementById('fieldLeadStatus').value     = data.leadStatus     || '';
  document.getElementById('fieldInquiry').value        = data.inquiry        || '';
  document.getElementById('fieldAddress').value        = data.address        || '';
  document.getElementById('fieldLeadSource').value     = data.leadSource     || '';
  document.getElementById('fieldPropertyType').value   = data.propertyType   || '';
  document.getElementById('fieldQuoteAmount').value    = data.quoteAmount    || '';
  document.getElementById('nameError').textContent     = '';
  document.getElementById('modalOverlay').classList.add('open');
  document.getElementById('fieldName').focus();
}

function closeModal() {
  document.getElementById('modalOverlay').classList.remove('open');
  editingId = null;
}

function openEdit(id) {
  const row = rows.find(r => r.id === id);
  if (!row) return;
  editingId = id;
  openModal('Edit Lead', row);
}

// ─── FORM SUBMIT ───────────────────────────────────────────────────────
document.getElementById('entryForm').addEventListener('submit', async function(e) {
  e.preventDefault();

  const name = document.getElementById('fieldName').value.trim();
  if (!name) {
    document.getElementById('nameError').textContent = 'Client name is required.';
    document.getElementById('fieldName').focus();
    return;
  }

  const entry = {
    name,
    phone:        document.getElementById('fieldPhone').value.trim(),
    email:        document.getElementById('fieldEmail').value.trim(),
    inquiryDate:  document.getElementById('fieldInquiryDate').value,
    leadStatus:   document.getElementById('fieldLeadStatus').value,
    inquiry:      document.getElementById('fieldInquiry').value.trim(),
    address:      document.getElementById('fieldAddress').value.trim(),
    leadSource:   document.getElementById('fieldLeadSource').value.trim(),
    propertyType: document.getElementById('fieldPropertyType').value.trim(),
    quoteAmount:  document.getElementById('fieldQuoteAmount').value,
  };

  const saveBtn = document.querySelector('.btn-save');
  saveBtn.disabled = true;
  saveBtn.textContent = 'Saving…';

  try {
    if (editingId !== null) {
      const record = await apiUpdate(editingId, entry);
      const idx = rows.findIndex(r => r.id === editingId);
      if (idx !== -1) rows[idx] = airtableToRow(record);
      showToast('Lead updated successfully');
    } else {
      const record = await apiCreate(entry);
      rows.push(airtableToRow(record));
      const q = document.getElementById('globalSearch').value;
      const filtered = q.trim() ? rows.filter(r => r.name.toLowerCase().includes(q.trim().toLowerCase())) : rows;
      currentPage = Math.ceil(filtered.length / PAGE_SIZE) || 1;
      showToast('Lead added successfully');
    }
    renderTable(document.getElementById('globalSearch').value);
    closeModal();
  } catch (err) {
    console.error('Save error:', err);
    showToast('Failed to save — check console for details');
  } finally {
    saveBtn.disabled = false;
    saveBtn.textContent = 'Save';
  }
});

// ─── DELETE CONFIRM ────────────────────────────────────────────────────
let deleteTargetId = null;

function openDelete(id) {
  const row = rows.find(r => r.id === id);
  if (!row) return;
  deleteTargetId = id;
  document.getElementById('confirmMsg').textContent =
    `Are you sure you want to delete "${row.name}"? It will be moved to Delete History.`;
  document.getElementById('confirmOverlay').classList.add('open');
}

function closeConfirm() {
  document.getElementById('confirmOverlay').classList.remove('open');
  deleteTargetId = null;
}

document.getElementById('confirmCancel').addEventListener('click', closeConfirm);
document.getElementById('confirmOverlay').addEventListener('click', function(e) {
  if (e.target === this) closeConfirm();
});

document.getElementById('confirmOk').addEventListener('click', async function() {
  if (deleteTargetId === null) return;

  const deletedRow = rows.find(r => r.id === deleteTargetId);
  const okBtn = document.getElementById('confirmOk');
  okBtn.disabled = true;
  okBtn.textContent = 'Deleting…';

  try {
    await apiDelete(deleteTargetId);
    if (deletedRow) saveToDeletedHistory(deletedRow);
    rows = rows.filter(r => r.id !== deleteTargetId);
    renderTable(document.getElementById('globalSearch').value);
    showToast('Lead moved to Delete History');
    closeConfirm();
  } catch (err) {
    console.error('Delete error:', err);
    showToast('Failed to delete — check console for details');
    okBtn.disabled = false;
    okBtn.textContent = 'Delete';
  }
});

// ─── DELETE HISTORY (localStorage) ─────────────────────────────────────
function saveToDeletedHistory(row) {
  const deletedRows = JSON.parse(localStorage.getItem('deletedRows')) || [];
  deletedRows.unshift(Object.assign({}, row, { deletedAt: new Date().toLocaleString() }));
  localStorage.setItem('deletedRows', JSON.stringify(deletedRows));
}

// ─── SEARCH ───────────────────────────────────────────────────────────
document.getElementById('globalSearch').addEventListener('input', function() {
  currentPage = 1;
  renderTable(this.value);
});

// ─── MODAL CONTROLS ──────────────────────────────────────────────────
document.getElementById('addNewBtn').addEventListener('click', function() {
  editingId = null;
  openModal('Add New Lead');
});
document.getElementById('modalClose').addEventListener('click', closeModal);
document.getElementById('btnCancel').addEventListener('click', closeModal);
document.getElementById('modalOverlay').addEventListener('click', function(e) {
  if (e.target === this) closeModal();
});

// ─── TOAST ─────────────────────────────────────────────────────────
function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._t);
  t._t = setTimeout(() => t.classList.remove('show'), 2800);
}

// ─── KEYBOARD SHORTCUTS ──────────────────────────────────────────────
document.addEventListener('keydown', function(e) {
  if (e.key === 'Escape') { closeModal(); closeConfirm(); }
});

// ─── INIT ────────────────────────────────────────────────────────────
loadData();
