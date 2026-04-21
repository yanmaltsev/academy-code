// Страница вывода, добавления и редактирования хэштегов
import React, { useEffect, useState, useCallback } from 'react';
import AddHashtagsModal from '../../components/Modal/Admin/AddHashtag/AddHashtag';
import './Hashtags.css';
import { adminFetch } from '../../api/adminFetch';
import { toast } from 'sonner';
import EditHashtagModal from '../../components/Modal/Admin/EditHashtagModal/EditHashtagModal';

const ITEMS_PER_PAGE = 15;

const Hashtags = () => {
    const [hashtags, setHashtags] = useState([]);
    const [loading, setLoading] = useState(true);
    const [currentPage, setCurrentPage] = useState(1);
    const [isAddHashtagsModalOpen, setIsAddHashtagsModalOpen] = useState(false);
    const [isEditHashtagModalOpen, setIsEditHashtagModalOpen] = useState(false);
    const [hashtagId, setHashtagId] = useState("");

    const loadData = useCallback(async () => {
        const token = localStorage.getItem('adminToken');

        setLoading(true);

        try {
            const hashtagsRes = await adminFetch(`http://localhost:5000/api/admin/getHashtags`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });
            const hashtagsData = await hashtagsRes.json();

            if (hashtagsData.success) {
                setHashtags(hashtagsData.requests);
                setCurrentPage(1);
            }
        } catch (e) {
            console.error('Ошибка при загрузке данных:', e);
        } finally {
            setLoading(false);
        }
    }, []);

    const deleteHashtag = async (id) => {
        if (!window.confirm('Вы уверены, что хотите удалить этот хэштег?')) {
            return;
        }

        const token = localStorage.getItem('adminToken');

        try {
            const response = await adminFetch('http://localhost:5000/api/admin/deleteHashtag', {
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

            toast.success('Хэштег успешно удален');
            loadData();

        } catch (err) {
            console.error('Ошибка:', err);
        }
    };

    useEffect(() => {
        loadData();
    }, [loadData]);

    if (loading) return <div className="adminLoading">Загрузка...</div>;

    const totalPages = Math.ceil(hashtags.length / ITEMS_PER_PAGE);
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    const end = start + ITEMS_PER_PAGE;
    const currentItems = hashtags.slice(start, end);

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
    <div className="admin-content-gap">

        <button className="admin-button" onClick={() => setIsAddHashtagsModalOpen(true)}>Добавить</button>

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
                    <th>Название</th>
                    <th>Создан</th>
                    <th>Обновлен</th>
                    <th>Изменить</th>
                </tr>
            </thead>
            <tbody>
                {currentItems.length > 0 ? (
                    currentItems.map((f) => (
                    <tr key={f.id}>
                        <td>{f.id}</td>
                        <td>{f.name}</td>
                        <td>{new Date(f.created_at).toLocaleString('ru-RU')}</td>
                        <td>{new Date(f.updated_at).toLocaleString('ru-RU')}</td>
                        <td>
                            <div className="edit-cell">
                                <button className="admin-button" onClick={() => { setIsEditHashtagModalOpen(true); setHashtagId(f.id); }}>
                                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                                        <path d="M12.146.146a.5.5 0 0 1 .708 0l3 3a.5.5 0 0 1 0 .708l-10 10a.5.5 0 0 1-.168.11l-5 2a.5.5 0 0 1-.65-.65l2-5a.5.5 0 0 1 .11-.168zM11.207 2.5 13.5 4.793 14.793 3.5 12.5 1.207zm1.586 3L10.5 3.207 4 9.707V10h.5a.5.5 0 0 1 .5.5v.5h.5a.5.5 0 0 1 .5.5v.5h.293zm-9.761 5.175-.106.106-1.528 3.821 3.821-1.528.106-.106A.5.5 0 0 1 5 12.5V12h-.5a.5.5 0 0 1-.5-.5V11h-.5a.5.5 0 0 1-.468-.325"/>
                                    </svg>
                                </button>                                     
                                <button className="admin-button" onClick={() => deleteHashtag(f.id)}>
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
                    <tr><td colSpan="5">Нет хэштегов</td></tr>
                )}
            </tbody>
        </table>

        <AddHashtagsModal
            isOpen={isAddHashtagsModalOpen}
            onClose={() => setIsAddHashtagsModalOpen(false)}
            onHashtagAdded={loadData}
        />

        <EditHashtagModal
            isOpen={isEditHashtagModalOpen}
            onClose={() => setIsEditHashtagModalOpen(false)}
            hashtagId={hashtagId}
            onHashtagUpdated={loadData}
        />

    </div>
  );
};

export default Hashtags;