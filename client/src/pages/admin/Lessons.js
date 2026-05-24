// Страница вывода уроков
import React, { useEffect, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import './Lessons.css';
import { adminFetch } from '../../api/adminFetch';
import AddLessonModal from '../../components/Modal/Admin/AddLessonModal/AddLessonModal';
import EditLessonModal from '../../components/Modal/Admin/EditLessonModal/EditLessonModal';
import { toast } from 'sonner';

const ITEMS_PER_PAGE = 15;
const DEBOUNCE_DELAY = 1200;

const Lessons = () => {
    const [lessons, setLessons] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isAddLessonModalOpen, setIsAddLessonModalOpen] = useState(false);
    const [lessonId, setLessonId] = useState('');
    const [isEditLessonModalOpen, setIsEditLessonModalOpen] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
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
            const lessonsRes = await adminFetch(`http://localhost:5000/api/admin/lessons/get?search=${encodedSearch}`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });
            const lessonsData = await lessonsRes.json();

            if (lessonsData.success) {
                setLessons(lessonsData.requests);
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

    const deleteLesson = async (id) => {
        if (!window.confirm('Вы уверены, что хотите удалить этот урок?')) {
            return;
        }

        const token = localStorage.getItem('adminToken');

        try {
            const response = await adminFetch('http://localhost:5000/api/admin/lessons/delete', {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ id }),
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                toast.error(data.message || 'Не удалось удалить урок');
                return;
            }

            toast.success('Урок успешно удален');
            loadData();
        } catch (err) {
            console.error('Ошибка:', err);
        }
    };

    if (loading) return <div className="adminLoading">Загрузка...</div>;

    const totalPages = Math.ceil(lessons.length / ITEMS_PER_PAGE);
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    const end = start + ITEMS_PER_PAGE;
    const currentItems = lessons.slice(start, end);

    const goToPage = (page) => {
        if (page >= 1 && page <= totalPages) setCurrentPage(page);
    };

    const getPageNumbers = (current, total) => {
        const maxVisible = 3;
        const side = Math.floor(maxVisible / 2);

        let pageStart = current - side;
        let pageEnd = current + side;

        if (pageStart < 1) {
            pageEnd += 1 - pageStart;
            pageStart = 1;
        }
        if (pageEnd > total) {
            pageStart -= pageEnd - total;
            pageEnd = total;
        }

        if (pageStart < 1) pageStart = 1;
        if (pageEnd > total) pageEnd = total;

        const pages = [];

        if (pageStart > 1) {
            pages.push(1);
            if (pageStart > 2) pages.push('...');
        }

        for (let i = pageStart; i <= pageEnd; i++) {
            pages.push(i);
        }

        if (pageEnd < total) {
            if (pageEnd < total - 1) pages.push('...');
            pages.push(total);
        }

        return pages;
    };

    return (
        <div className="admin-content-gap">
            {createPortal(
                <input
                    className="form-input"
                    type="text"
                    value={search}
                    placeholder="Поиск по названию"
                    onChange={(e) => setSearch(e.target.value)}
                />,
                document.getElementById('header-content')
            )}

            <div className='top-flex'>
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
                <button className="admin-button" onClick={() => setIsAddLessonModalOpen(true)}>Добавить</button>
            </div>

            <table className="adminTable">
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Название</th>
                        <th>Тип</th>
                        <th>Баллы</th>
                        <th>Автор</th>
                        <th></th>
                    </tr>
                </thead>
                <tbody>
                    {currentItems.length > 0 ? (
                        currentItems.map((lesson) => (
                            <tr key={lesson.id}>
                                <td>{lesson.id}</td>
                                <td>{lesson.name || '-'}</td>
                                <td>{lesson.type_name || '-'}</td>
                                <td>{lesson.scores || '-'}</td>
                                <td>{lesson.user_name || '-'} {lesson.user_surname || '-'}</td>
                                <td>
                                    <div className="edit-cell">
                                        <button className="admin-button" onClick={() => { setIsEditLessonModalOpen(true); setLessonId(lesson.id); }}>
                                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                                                <path d="M12.146.146a.5.5 0 0 1 .708 0l3 3a.5.5 0 0 1 0 .708l-10 10a.5.5 0 0 1-.168.11l-5 2a.5.5 0 0 1-.65-.65l2-5a.5.5 0 0 1 .11-.168zM11.207 2.5 13.5 4.793 14.793 3.5 12.5 1.207zm1.586 3L10.5 3.207 4 9.707V10h.5a.5.5 0 0 1 .5.5v.5h.5a.5.5 0 0 1 .5.5v.5h.293zm-9.761 5.175-.106.106-1.528 3.821 3.821-1.528.106-.106A.5.5 0 0 1 5 12.5V12h-.5a.5.5 0 0 1-.5-.5V11h-.5a.5.5 0 0 1-.468-.325"/>
                                            </svg>
                                        </button>
                                        <button className="admin-button" onClick={() => deleteLesson(lesson.id)}>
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
                            <td colSpan="6">Нет уроков</td>
                        </tr>
                    )}
                </tbody>
            </table>

            <AddLessonModal
                isOpen={isAddLessonModalOpen}
                onClose={() => setIsAddLessonModalOpen(false)}
                onLessonAdded={loadData}
            />

            <EditLessonModal
                isOpen={isEditLessonModalOpen}
                onClose={() => setIsEditLessonModalOpen(false)}
                lessonId={lessonId}
                onLessonUpdated={loadData}
            />
        </div>
    );
};

export default Lessons;
