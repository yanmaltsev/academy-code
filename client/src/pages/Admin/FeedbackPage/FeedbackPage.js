// Страница вывода обратной связи
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './FeedbackPage.css';
import { adminFetch } from '../../../api/adminFetch';
import { API_BASE_URL } from '../../../api/api';

const Feedback = () => {
    const navigate = useNavigate();
    const [feedback, setFeedback] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadData = async () => {
            const token = localStorage.getItem('adminToken');

            setLoading(true);

            try {
                const feedbackRes = await adminFetch(`${API_BASE_URL}/admin/getFeedback`, {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                });
                const feedbackData = await feedbackRes.json();

                if (feedbackData.success) {
                    setFeedback(feedbackData.requests);
                }
            } catch (e) {
                console.error('Ошибка при загрузке данных:', e);
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, [navigate]);

    if (loading) return <div className="adminLoading">Загрузка...</div>;

    return (
        <div>
            <table className="adminTable">
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Запрос</th>
                        <th>Тип запроса</th>
                        <th>Пользователь</th>
                    </tr>
                </thead>
                <tbody>
                    {feedback.length > 0 ? (
                        feedback.map((f) => (
                            <tr key={f.id}>
                                <td>{f.id}</td>
                                <td>{f.feedback || '-'}</td>
                                <td>{f.type === 1 ? 'Обычный запрос' : 'Просьба на тему курсов'}</td>
                                <td>{(f.name || '') + ' ' + (f.surname || '') || '-'}</td>
                            </tr>
                        ))
                    ) : (
                        <tr>
                            <td colSpan="4">Нет заявок</td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
    );
};

export default Feedback;