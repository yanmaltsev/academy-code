import React, { useEffect, useState, useCallback } from 'react';
import AddBusinessTypeModal from '../../../components/Modal/Admin/AddBusinessTypeModal/AddBusinessTypeModal';
import './CarBusinessPage.css';
import { adminFetch } from '../../../api/adminFetch';
import { API_BASE_URL } from '../../../api/api';
import { toast } from 'sonner';
import EditBusinessTypeModal from '../../../components/Modal/Admin/EditBusinessTypeModal/EditBusinessTypeModal';

const ITEMS_PER_PAGE = 15;

const CarBusiness = () => {
    const [businessType, setBusinessType] = useState([]);
    const [loading, setLoading] = useState(true);
    const [currentPage, setCurrentPage] = useState(1);
    const [isAddBusinessTypeModalOpen, setIsAddBusinessTypeModalOpen] = useState(false);
    const [isEditBusinessTypeModalOpen, setIsEditBusinessTypeModalOpen] = useState(false);
    const [businessTypeId, setBusinessTypeId] = useState("");

    const loadData = useCallback(async () => {
        const token = localStorage.getItem('adminToken');

        setLoading(true);

        try {
            const businessTypeRes = await adminFetch(`${API_BASE_URL}/admin/businessTypes`, {
                method: 'GET',
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });
            const businessTypeData = await businessTypeRes.json();

            if (businessTypeData.success) {
                setBusinessType(businessTypeData.requests);
            }
        } catch (e) {
            console.error('Ошибка при загрузке данных:', e);
        } finally {
            setLoading(false);
        }
    }, []);

    const deleteBusinessType = async (id) => {
        if (!window.confirm('Вы уверены, что хотите удалить этот тип бизнеса?')) {
            return;
        }

        const token = localStorage.getItem('adminToken');

        try {
            const response = await adminFetch(`${API_BASE_URL}/admin/businessTypes`, {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ id }),
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                console.error('Ошибка:', data.message);
                return;
            }

            toast.success('Тип бизнеса успешно удален');
            loadData();

        } catch (err) {
            console.error('Ошибка:', err);
        }
    };

    useEffect(() => {
        loadData();
    }, [loadData]);

    if (loading) return <div className="adminLoading">Загрузка...</div>;

    const totalPages = Math.ceil(businessType.length / ITEMS_PER_PAGE);
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    const end = start + ITEMS_PER_PAGE;
    const currentItems = businessType.slice(start, end);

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

            <button className="admin-button" onClick={() => setIsAddBusinessTypeModalOpen(true)}>Добавить</button>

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

            <table className="adminTable">
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Тип</th>
                        <th>Изменить</th>
                    </tr>
                </thead>
                <tbody>
                    {currentItems.length > 0 ? (
                        currentItems.map((b) => (
                            <tr key={b.id}>
                                <td>{b.id}</td>
                                <td>{b.name || '-'}</td>
                                <td>
                                    <div className="edit-cell">
                                        <button className="admin-button" onClick={() => { setIsEditBusinessTypeModalOpen(true); setBusinessTypeId(b.id); }}>
                                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                                                <path d="M12.146.146a.5.5 0 0 1 .708 0l3 3a.5.5 0 0 1 0 .708l-10 10a.5.5 0 0 1-.168.11l-5 2a.5.5 0 0 1-.65-.65l2-5a.5.5 0 0 1 .11-.168zM11.207 2.5 13.5 4.793 14.793 3.5 12.5 1.207zm1.586 3L10.5 3.207 4 9.707V10h.5a.5.5 0 0 1 .5.5v.5h.5a.5.5 0 0 1 .5.5v.5h.293zm-9.761 5.175-.106.106-1.528 3.821 3.821-1.528.106-.106A.5.5 0 0 1 5 12.5V12h-.5a.5.5 0 0 1-.5-.5V11h-.5a.5.5 0 0 1-.468-.325"/>
                                            </svg>
                                        </button> 
                                        <button className="admin-button" onClick={() => deleteBusinessType(b.id)}>
                                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                                                <path d="M5.5 5.5A.5.5 0 0 1 6 6v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5m2.5 0a.5.5 0 0 1 .5.5v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5m3 .5a.5.5 0 0 0-1 0v6a.5.5 0 0 0 1 0z"/>
                                                <path d="M14.5 3a1 1 0 0 1-1 1H13v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4h-.5a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1H6a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1h3.5a1 1 0 0 1 1 1zM4.118 4 4 4.059V13a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V4.059L11.882 4zM2.5 3h11V2h-11z"/>
                                            </svg>
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))
                    ) : (
                        <tr>
                            <td colSpan="3">Нет типов бизнеса</td>
                        </tr>
                    )}
                </tbody>
            </table>

            <AddBusinessTypeModal
                isOpen={isAddBusinessTypeModalOpen}
                onClose={() => setIsAddBusinessTypeModalOpen(false)}
                onBusinessTypeAdded={loadData}
            />

            <EditBusinessTypeModal
                isOpen={isEditBusinessTypeModalOpen}
                onClose={() => setIsEditBusinessTypeModalOpen(false)}
                businessTypeId={businessTypeId}
                onBusinessTypeUpdated={loadData}
            />

        </div>
    );
};

export default CarBusiness;