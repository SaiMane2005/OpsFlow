import { ChevronLeft, ChevronRight } from 'lucide-react'
import Button from '../common/Button'

export default function Pagination({ pagination, onPage }) {
  const { page, limit, total, totalPages } = pagination
  const first = (page - 1) * limit + 1
  const last = Math.min(page * limit, total)
  return (
    <nav className="pagination" aria-label="Incident pages">
      <p>{total === 0 ? '0 incidents' : first > last ? total + ' incidents' : first + '–' + last + ' of ' + total + ' incidents'}</p>
      {totalPages > 0 && <div>
        <Button kind="secondary" onClick={() => onPage(Math.min(page - 1, totalPages))} disabled={page <= 1} aria-label="Previous page"><ChevronLeft size={16} /></Button>
        <span aria-live="polite">Page {page} of {totalPages}</span>
        <Button kind="secondary" onClick={() => onPage(page + 1)} disabled={page >= totalPages || page >= 1000000} aria-label="Next page"><ChevronRight size={16} /></Button>
      </div>}
    </nav>
  )
}
