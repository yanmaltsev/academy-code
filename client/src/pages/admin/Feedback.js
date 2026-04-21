// Страница вывода обратной связи
import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import './Feedback.css';
import { toast } from 'sonner';
import { adminFetch } from '../../api/adminFetch';

const ITEMS_PER_PAGE = 15;

const Feedback = () => {
    const navigate = useNavigate();
    const [feedback, setFeedback] = useState([]);
    const [loading, setLoading] = useState(true);
    const [currentPage, setCurrentPage] = useState(1);
    const [filterType, setFilterType] = useState('all');
    const [status, setStatus] = useState('all');
    const [archive, setArchive] = useState('FALSE');
    const [feedbackCheckbox, setFeedbackCheckbox] = useState([]);

    const loadData = async () => {
        const token = localStorage.getItem('adminToken');

        setLoading(true);

        try {
            const feedbackRes = await adminFetch(`http://localhost:5000/api/admin/getFeedback?type=${filterType}&status=${status}&archive=${archive}`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });
            const feedbackData = await feedbackRes.json();

            if (feedbackData.success) {
                setFeedback(feedbackData.requests);
                setCurrentPage(1);
            }
        } catch (e) {
            console.error('Ошибка при загрузке данных:', e);
        } finally {
            setLoading(false);
        }
    };
        
    useEffect(() => {
        loadData();
    }, [filterType, status, archive, navigate]);

    const changeStatus = async (id, newStatus) => {
        const token = localStorage.getItem('adminToken');

        try {
            const feedbackRes = await adminFetch(`http://localhost:5000/api/admin/changeFeedbackStatus?id=${id}&status=${newStatus}`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });
            const feedbackData = await feedbackRes.json();

            if (feedbackData.success) {
                console.log('Статус сохранен');
                setFeedback(prevFeedback => 
                    prevFeedback.map(item => 
                        item.id === id ? { ...item, status: newStatus } : item
                    )
                );
            }
        } catch (e) {
            console.error('Ошибка при сохранении статуса:', e);
        }
    }

    const putInArchive = async () => {
        const token = localStorage.getItem('adminToken');

        try {
            const feedbackRes = await adminFetch(`http://localhost:5000/api/admin/putFeedbackToArchive`, {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ feedbackCheckbox })
            });
            const feedbackData = await feedbackRes.json();

            if (feedbackData.success) {
                toast.success('Заявки положены в архив');
                setFeedbackCheckbox([]);
                loadData();
            }
        } catch (e) {
            console.error('Ошибка:', e);
            toast.error('Произошла ошибка');
        }
    }

    const removeFromArchive = async () => {
        const token = localStorage.getItem('adminToken');

        try {
            const feedbackRes = await adminFetch(`http://localhost:5000/api/admin/removeFeedbackFromArchive`, {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ feedbackCheckbox })
            });
            const feedbackData = await feedbackRes.json();

            if (feedbackData.success) {
                toast.success('Заявки убраны из архива');
                setFeedbackCheckbox([]);
                loadData();
            }
        } catch (e) {
            console.error('Ошибка:', e);
            toast.error('Произошла ошибка');
        }
    }

    if (loading) return <div className="adminLoading">Загрузка...</div>;

    const totalPages = Math.ceil(feedback.length / ITEMS_PER_PAGE);
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    const end = start + ITEMS_PER_PAGE;
    const currentItems = feedback.slice(start, end);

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

    const checkboxList = (feedbackId) => {
        setFeedbackCheckbox(prev => {
            if (prev.includes(feedbackId)) {
                return prev.filter(id => id !== feedbackId);
            } else {
                return [...prev, feedbackId];
            }
        });
    };

    return (
    <div className="admin-content-gap">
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
            <div className='filter-gap'>
                <select className="admin-select" value={archive} onChange={(e) => setArchive(e.target.value)}>
                    <option value="FALSE">Активные</option>
                    <option value="TRUE">Архивные</option>
                </select>
                <select className="admin-select" value={status} onChange={(e) => setStatus(e.target.value)}>
                    <option value="all">Любой статус</option>
                    <option value="new">Новый</option>
                    <option value="in_action">Выполняется</option>
                    <option value="closed">Закрыт</option>
                </select>
                <select className="admin-select" value={filterType} onChange={(e) => setFilterType(e.target.value)}>
                    <option value="all">Все типы запросов</option>
                    <option value="regular">Обычный запрос</option>
                    <option value="courses">Курсы</option>
                </select>
            </div>,
            document.getElementById('header-content')
        )}

        <button 
            disabled={feedbackCheckbox.length < 1} 
            onClick={() => archive === "TRUE" ? removeFromArchive() : putInArchive()} 
            className="admin-button">
            {archive === "TRUE" ? "Вернуть из архива" : "Убрать в архив"}
        </button>

        <table className="adminTable">
            <colgroup>
                <col style={{ width: '2%' }} />
                <col style={{ width: '3%' }} />
                <col style={{ width: '50%' }} />
                <col style={{ width: '15%' }} />
                <col style={{ width: '15%' }} />
                <col style={{ width: '15%' }} />
            </colgroup>
            <thead>
                <tr>
                    <th></th>
                    <th>ID</th>
                    <th>Запрос</th>
                    <th>Тип запроса</th>
                    <th>Пользователь</th>
                    <th>Статус</th>
                </tr>
            </thead>
            <tbody>
                {currentItems.length > 0 ? (
                    currentItems.map((f) => (
                    <tr key={f.id}>
                        <td><input type='checkbox' checked={feedbackCheckbox.includes(f.id)} onChange={() => checkboxList(f.id)} /></td>
                        <td>{f.id}</td>
                        <td className={`status-${f.status}`}>{f.feedback || '-'}</td>
                        <td>{f.type === 1 ? 'Обычный запрос' : 'Просьба на тему курсов'}</td>
                        <td>{(f.name || '') + ' ' + (f.surname || '') || '-'}</td>
                        <td>
                            <select className="admin-select" value={f.status} onChange={(e) => changeStatus(f.id, e.target.value)}>
                                <option value="new">Новый</option>
                                <option value="in_action">Выполняется</option>
                                <option value="closed">Закрыт</option>
                            </select>
                        </td>
                    </tr>
                    ))
                ) : (
                    <tr><td colSpan="4">Нет заявок</td></tr>
                )}
            </tbody>
        </table>
    </div>
  );
};

export default Feedback;