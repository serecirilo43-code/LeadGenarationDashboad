import { pageNumbers } from '../utils/helpers'

export default function Pagination({ currentPage, totalPages, totalItems, pageSize, onPageChange }) {
  const from = (currentPage - 1) * pageSize + 1
  const to   = Math.min(currentPage * pageSize, totalItems)
  const nums = pageNumbers(currentPage, totalPages)

  return (
    <div className="pagination-bar">
      <span className="page-info">
        Showing {from}–{to} of {totalItems} lead{totalItems !== 1 ? 's' : ''}
      </span>
      <div className="page-btns">
        <button
          className="page-btn page-nav"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          aria-label="Previous"
        >
          <svg viewBox="0 0 20 20" fill="currentColor" width="14" height="14">
            <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
          </svg>
        </button>

        {nums.map((n, i) =>
          n === '…' ? (
            <span key={`dots-${i}`} className="page-dots">…</span>
          ) : (
            <button
              key={n}
              className={`page-btn${n === currentPage ? ' active' : ''}`}
              onClick={() => onPageChange(n)}
            >
              {n}
            </button>
          )
        )}

        <button
          className="page-btn page-nav"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          aria-label="Next"
        >
          <svg viewBox="0 0 20 20" fill="currentColor" width="14" height="14">
            <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
          </svg>
        </button>
      </div>
    </div>
  )
}
