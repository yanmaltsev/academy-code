import React, { useState, useEffect } from 'react';
import './Pagination.css';
import Icon from '../Icon/Icon';

const Pagination = ({ currentPage, totalPages, onPageChange }) => {
    const [maxVisible, setMaxVisible] = useState(5);

    useEffect(() => {
        const handleResize = () => {
            if (window.innerWidth <= 768) {
                setMaxVisible(2);
            } else {
                setMaxVisible(5);
            }
        };

        handleResize();
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    const getPageNumbers = () => {
        const pages = [];
        let startPage = Math.max(1, currentPage - Math.floor(maxVisible / 2));
        let endPage = Math.min(totalPages, startPage + maxVisible - 1);

        if (endPage - startPage + 1 < maxVisible) {
            startPage = Math.max(1, endPage - maxVisible + 1);
        }

        for (let i = startPage; i <= endPage; i++) {
            pages.push(i);
        }

        return pages;
    };

    if (totalPages <= 1) return null;

    return (
        <div className="pagination">
            <button
                className="pagination-btn"
                onClick={() => onPageChange(currentPage - 1)}
                disabled={currentPage === 1}
                aria-label="Предыдущая страница"
            >
                <Icon url='/images/icons/arrow_back.svg' width={8} height={16} />
            </button>

            {getPageNumbers()[0] > 1 && (
                <>
                    <button
                        className="pagination-btn"
                        onClick={() => onPageChange(1)}
                    >
                        1
                    </button>
                    {getPageNumbers()[0] > 2 && (
                        <span className="pagination-dots pagination-btn disabled">
                            ...
                        </span>
                    )}
                </>
            )}

            {getPageNumbers().map(page => (
                <button
                    key={page}
                    className={`pagination-btn ${currentPage === page ? 'active' : ''}`}
                    onClick={() => onPageChange(page)}
                >
                    {page}
                </button>
            ))}

            {getPageNumbers()[getPageNumbers().length - 1] < totalPages && (
                <>
                    {getPageNumbers()[getPageNumbers().length - 1] < totalPages - 1 && (
                        <span className="pagination-dots pagination-btn disabled">
                            ...
                        </span>
                    )}
                    <button
                        className="pagination-btn"
                        onClick={() => onPageChange(totalPages)}
                    >
                        {totalPages}
                    </button>
                </>
            )}

            <button
                className="pagination-btn"
                onClick={() => onPageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
                aria-label="Следующая страница"
            >
                <Icon url='/images/icons/arrow_back.svg' width={8} height={16} />
            </button>
        </div>
    );
};

export default Pagination;