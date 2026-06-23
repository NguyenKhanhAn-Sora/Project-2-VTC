import React from 'react';
import classNames from 'classnames/bind';
import styles from './Pagination.module.scss';

const cx = classNames.bind(styles);

function Pagination({ 
  currentPage = 1, 
  totalPages = 1, 
  totalItems = 0,
  itemsPerPage = 10,
  onPageChange,
  showInfo = true,
  maxVisiblePages = 5
}) {
  if (totalPages <= 1) return null;

  const getVisiblePages = () => {
    const delta = Math.floor(maxVisiblePages / 2);
    const start = Math.max(1, currentPage - delta);
    const end = Math.min(totalPages, start + maxVisiblePages - 1);
    
    const pages = [];
    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    
    return pages;
  };

  const visiblePages = getVisiblePages();
  const startItem = (currentPage - 1) * itemsPerPage + 1;
  const endItem = Math.min(currentPage * itemsPerPage, totalItems);

  return (
    <div className={cx('pagination-container')}>
      {showInfo && (
        <div className={cx('pagination-info')}>
          Hiển thị {startItem}-{endItem} trong tổng số {totalItems} mục
        </div>
      )}
      
      <div className={cx('pagination-controls')}>
        {/* Nút Previous */}
        <button
          className={cx('pagination-btn', 'prev-btn', { disabled: currentPage === 1 })}
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          title="Trang trước"
        >
          <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
            <path d="M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z"/>
          </svg>
        </button>

        {/* Nút trang đầu */}
        {visiblePages[0] > 1 && (
          <>
            <button
              className={cx('pagination-btn', 'page-btn')}
              onClick={() => onPageChange(1)}
            >
              1
            </button>
            {visiblePages[0] > 2 && (
              <span className={cx('pagination-ellipsis')}>...</span>
            )}
          </>
        )}

        {/* Các trang hiển thị */}
        {visiblePages.map(page => (
          <button
            key={page}
            className={cx('pagination-btn', 'page-btn', { active: page === currentPage })}
            onClick={() => onPageChange(page)}
          >
            {page}
          </button>
        ))}

        {/* Nút trang cuối */}
        {visiblePages[visiblePages.length - 1] < totalPages && (
          <>
            {visiblePages[visiblePages.length - 1] < totalPages - 1 && (
              <span className={cx('pagination-ellipsis')}>...</span>
            )}
            <button
              className={cx('pagination-btn', 'page-btn')}
              onClick={() => onPageChange(totalPages)}
            >
              {totalPages}
            </button>
          </>
        )}

        {/* Nút Next */}
        <button
          className={cx('pagination-btn', 'next-btn', { disabled: currentPage === totalPages })}
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          title="Trang tiếp"
        >
          <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
            <path d="M8.59 16.59L10 18l6-6-6-6-1.41 1.41L13.17 12z"/>
          </svg>
        </button>
      </div>
    </div>
  );
}

export default Pagination; 