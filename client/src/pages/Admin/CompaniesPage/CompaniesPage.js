// Страница вывода компаний
import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { createPortal } from 'react-dom';
import './CompaniesPage.css';
import { adminFetch } from '../../../api/adminFetch';
import { API_BASE_URL } from '../../../api/api';
import CheckEmployeesModal from '../../../components/Modal/Admin/CheckEmployeesModal/CheckEmployeesModal';

const ITEMS_PER_PAGE = 15;
const DEBOUNCE_DELAY = 1200;

const Companies = () => {
    const navigate = useNavigate();
    const [companies, setCompanies] = useState([]);
    const [companyId, setCompanyId] = useState("");
    const [companyName, setCompanyName] = useState("");
    const [loading, setLoading] = useState(true);
    const [currentPage, setCurrentPage] = useState(1);
    const [isCheckEmployeesModalOpen, setIsCheckEmployeesModalOpen] = useState(false);
    const [sortField, setSortField] = useState('id');
    const [sortOrder, setSortOrder] = useState('asc');
    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search);
        }, DEBOUNCE_DELAY);

        return () => clearTimeout(timer);
    }, [search]);

    const loadData = useCallback(async () => {
        const token = localStorage.getItem('adminToken');
        setLoading(true);

        try {
            const encodedSearch = encodeURIComponent(debouncedSearch);
            const companiesRes = await adminFetch(`${API_BASE_URL}/company/?search=${encodedSearch}`, {
                method: 'GET',
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });
            const companiesData = await companiesRes.json();

            if (companiesData.success) {
                setCompanies(companiesData.requests);
                setCurrentPage(1);
            }
        } catch (e) {
            console.error('Ошибка при загрузке данных:', e);
        } finally {
            setLoading(false);
        }
    }, [debouncedSearch]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    if (loading) return <div className="adminLoading">Загрузка...</div>;

    // Логика сортировки таблиц ------------------------------------
    const handleSort = (field) => {
        if (sortField === field) {
            setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
        } else {
            setSortField(field);
            setSortOrder('asc');
        }
    };

    const sortedCompanies = [...companies].sort((a, b) => {
        let valueA = a[sortField];
        let valueB = b[sortField];

        if (sortField === 'id' || sortField === 'total_employees') {
            valueA = Number(valueA) || 0;
            valueB = Number(valueB) || 0;
        } 
        else {
            valueA = String(valueA || '').toLowerCase();
            valueB = String(valueB || '').toLowerCase();
        }

        if (valueA < valueB) return sortOrder === 'asc' ? -1 : 1;
        if (valueA > valueB) return sortOrder === 'asc' ? 1 : -1;
        return 0;
    });
    // -------------------------------------------------------------

    const totalPages = Math.ceil(companies.length / ITEMS_PER_PAGE);
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    const end = start + ITEMS_PER_PAGE;
    const currentItems = sortedCompanies.slice(start, end);

    const goToPage = (page) => {
        if (page >= 1 && page <= totalPages) setCurrentPage(page);
    };

    const getPageNumbers = (current, total) => {
        const maxVisible = 3;
        const side = Math.floor(maxVisible / 2);

        let start = current - side;
        let end = current + side;

        if (start < 1) {
            end += 1 - start;
            start = 1;
        }
        if (end > total) {
            start -= end - total;
            end = total;
        }

        if (start < 1) start = 1;
        if (end > total) end = total;

        const pages = [];

        if (start > 1) {
            pages.push(1);
            if (start > 2) pages.push('...');
        }

        for (let i = start; i <= end; i++) {
            pages.push(i);
        }

        if (end < total) {
            if (end < total - 1) pages.push('...');
            pages.push(total);
        }

        return pages;
    };

    return (
        <div className='admin-content-gap'>
            {totalPages > 1 && (
                <div className="pagination-admin">
                    <button onClick={() => goToPage(currentPage - 1)} disabled={currentPage === 1}>←</button>

                    {getPageNumbers(currentPage, totalPages).map((page, index) => {
                    if (page === '...') {
                        return <span key={`dots-${index}`} className="ellipsis">...</span>;
                    }

                    return (
                        <button key={page} onClick={() => goToPage(page)} className={page === currentPage ? 'active' : ''}>
                            {page}
                        </button>
                    );
                    })}

                    <button onClick={() => goToPage(currentPage + 1)} disabled={currentPage === totalPages}>→</button>
                </div>
            )}

            {createPortal(
                <input className="form-input" type="text" value={search} placeholder='Поиск по названию' onChange={(e) => setSearch(e.target.value)} required />,
                document.getElementById('header-content')
            )}

            <table className="adminTable">
                <colgroup>
                    <col style={{ width: '5%' }} />
                    <col style={{ width: '45%' }} />
                    <col style={{ width: '35%' }} />
                    <col style={{ width: '15%' }} />
                </colgroup>
                <thead>
                    <tr>
                        <th onClick={() => handleSort('id')}>
                            ID {sortField === 'id' && (sortOrder === 'asc' ? '↑' : '↓')}
                        </th>
                        <th onClick={() => handleSort('name')}>
                            Компания {sortField === 'name' && (sortOrder === 'asc' ? '↑' : '↓')}
                        </th>
                        <th onClick={() => handleSort('owners')}>
                            ЛПР {sortField === 'owners' && (sortOrder === 'asc' ? '↑' : '↓')}
                        </th>
                        <th onClick={() => handleSort('total_employees')}>
                            Кол-во сотрудников {sortField === 'total_employees' && (sortOrder === 'asc' ? '↑' : '↓')}
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {currentItems.length > 0 ? (
                        currentItems.map((c) => (
                            <tr key={c.id}>
                                <td>{c.id}</td>
                                <td>{c.name === "Название компании" ? "-" : (c.name || "-")}</td>
                                <td>{c.owners || '-'}</td>
                                <td><a className='link-admin' onClick={() => { setIsCheckEmployeesModalOpen(true); setCompanyId(c.id); setCompanyName(c.name || ""); }}>{c.total_employees || '-'}</a></td>
                            </tr>
                        ))
                    ) : (
                        <tr>
                            <td colSpan="4">Нет компаний</td>
                        </tr>
                    )}
                </tbody>
            </table>

            <CheckEmployeesModal
                isOpen={isCheckEmployeesModalOpen}
                onClose={() => setIsCheckEmployeesModalOpen(false)}
                companyId={companyId}
                companyName={companyName}
            />

        </div>
    );
};

export default Companies;