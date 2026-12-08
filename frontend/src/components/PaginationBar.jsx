import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function PaginationBar({
  totalItems,
  currentPage,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 25, 50, 100],
  label = 'records'
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startIdx = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endIdx = Math.min(safePage * pageSize, totalItems);

  const visiblePages = Array.from({ length: totalPages }, (_, i) => i + 1).filter(
    (p) => p === 1 || p === totalPages || Math.abs(p - safePage) <= 2
  );

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: '14px',
        padding: '10px 16px',
        backgroundColor: 'var(--card-bg, #ffffff)',
        border: '1px solid var(--border-color, #e2e8f0)',
        borderRadius: '8px',
        flexWrap: 'wrap',
        gap: '12px'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap', fontSize: '13px', color: 'var(--text-muted, #64748b)' }}>
        <span>
          Showing <strong>{startIdx}</strong>–<strong>{endIdx}</strong> of <strong>{totalItems}</strong> {label}
        </span>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-main, #334155)', margin: 0 }}>
            Show:
          </label>
          <select
            className="form-control"
            value={pageSize}
            onChange={(e) => {
              onPageSizeChange(Number(e.target.value));
              onPageChange(1);
            }}
            style={{
              width: 'auto',
              minWidth: '78px',
              padding: '3px 8px',
              fontSize: '12px',
              fontWeight: 600,
              height: '30px',
              color: '#0f172a',
              backgroundColor: '#ffffff'
            }}
          >
            {pageSizeOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt} rows
              </option>
            ))}
          </select>
        </div>
      </div>

      {totalPages > 1 && (
        <div style={{ display: 'flex', gap: '5px', alignItems: 'center', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={safePage <= 1}
            onClick={() => onPageChange(Math.max(1, safePage - 1))}
            style={{ padding: '4px 10px', fontSize: '12px', display: 'inline-flex', alignItems: 'center', gap: '3px' }}
          >
            <ChevronLeft size={13} />
            <span>Prev</span>
          </button>

          {visiblePages.map((pageNum, idx) => (
            <React.Fragment key={pageNum}>
              {idx > 0 && pageNum - visiblePages[idx - 1] > 1 && (
                <span style={{ padding: '0 4px', color: 'var(--text-muted)', fontSize: '12px' }}>…</span>
              )}
              <button
                type="button"
                className={`btn btn-sm ${safePage === pageNum ? 'btn-primary' : 'btn-secondary'}`}
                style={{
                  minWidth: '30px',
                  padding: '4px 8px',
                  fontSize: '12px',
                  fontWeight: safePage === pageNum ? 700 : 500
                }}
                onClick={() => onPageChange(pageNum)}
              >
                {pageNum}
              </button>
            </React.Fragment>
          ))}

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={safePage >= totalPages}
            onClick={() => onPageChange(Math.min(totalPages, safePage + 1))}
            style={{ padding: '4px 10px', fontSize: '12px', display: 'inline-flex', alignItems: 'center', gap: '3px' }}
          >
            <span>Next</span>
            <ChevronRight size={13} />
          </button>
        </div>
      )}
    </div>
  );
}
