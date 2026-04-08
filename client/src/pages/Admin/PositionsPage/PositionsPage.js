// Страница вывода и редактирования должностей
import React, { useEffect, useState, useCallback } from 'react';
import './PositionsPage.css';
import { adminFetch } from '../../../api/adminFetch';
import { API_BASE_URL } from '../../../api/api';
import AddPositionsModal from '../../../components/Modal/Admin/AddPositionsModal/AddPositionsModal';
import EditPositionsModal from '../../../components/Modal/Admin/EditPositionsModal/EditPositionsModal';
import { toast } from 'sonner';

const Positions = () => {
    const [positions, setPositions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isAddPositionsModalOpen, setIsAddPositionsModalOpen] = useState(false);
    const [isEditPositionsModalOpen, setIsEditPositionsModalOpen] = useState(false);
    const [positionId, setPositionId] = useState("");

    const loadData = useCallback(async () => {
        const token = localStorage.getItem('adminToken');

        setLoading(true);

        try {
            const positionsRes = await adminFetch(`${API_BASE_URL}/admin/positions`, {
                method: 'GET',
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });
            const positionsData = await positionsRes.json();

            if (positionsData.success) {
                setPositions(positionsData.requests);
            }
        } catch (e) {
            console.error('Ошибка при загрузке данных:', e);
        } finally {
            setLoading(false);
        }
    }, []);

    const deletePosition = async (id) => {
        if (!window.confirm('Вы уверены, что хотите удалить эту должность?')) {
            return;
        }

        const token = localStorage.getItem('adminToken');

        try {
            const response = await adminFetch(`${API_BASE_URL}/admin/positions`, {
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

            toast.success('Должность успешно удалена');
            loadData();

        } catch (err) {
            console.error('Ошибка:', err);
        }
    };

    useEffect(() => {
        loadData();
    }, [loadData]);

    if (loading) return <div className="adminLoading">Загрузка...</div>;

    return (
        <div className="admin-content-gap">
            <button className="admin-button" onClick={() => setIsAddPositionsModalOpen(true)}>Добавить</button>
            <table className="adminTable">
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Название должности</th>
                        <th>Системное название</th>
                        <th>Описание</th>
                        <th>Изменить</th>
                    </tr>
                </thead>
                <tbody>
                    {positions.length > 0 ? (
                        positions.map((p) => (
                            <tr key={p.id}>
                                <td>{p.id}</td>
                                <td>{p.ru_name || '-'}</td>
                                <td>{p.name || '-'}</td>
                                <td>{p.description_courses || '-'}</td>
                                <td>
                                    {p.name !== "lpr" && (
                                        <div className="edit-cell">
                                            <button className="admin-button" onClick={() => { setIsEditPositionsModalOpen(true); setPositionId(p.id); }}>
                                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                                                    <path d="M12.146.146a.5.5 0 0 1 .708 0l3 3a.5.5 0 0 1 0 .708l-10 10a.5.5 0 0 1-.168.11l-5 2a.5.5 0 0 1-.65-.65l2-5a.5.5 0 0 1 .11-.168zM11.207 2.5 13.5 4.793 14.793 3.5 12.5 1.207zm1.586 3L10.5 3.207 4 9.707V10h.5a.5.5 0 0 1 .5.5v.5h.5a.5.5 0 0 1 .5.5v.5h.293zm-9.761 5.175-.106.106-1.528 3.821 3.821-1.528.106-.106A.5.5 0 0 1 5 12.5V12h-.5a.5.5 0 0 1-.5-.5V11h-.5a.5.5 0 0 1-.468-.325"/>
                                                </svg>
                                            </button>                                          
                                            <button className="admin-button" onClick={() => deletePosition(p.id)}>
                                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                                                    <path d="M5.5 5.5A.5.5 0 0 1 6 6v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5m2.5 0a.5.5 0 0 1 .5.5v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5m3 .5a.5.5 0 0 0-1 0v6a.5.5 0 0 0 1 0z"/>
                                                    <path d="M14.5 3a1 1 0 0 1-1 1H13v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4h-.5a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1H6a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1h3.5a1 1 0 0 1 1 1zM4.118 4 4 4.059V13a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V4.059L11.882 4zM2.5 3h11V2h-11z"/>
                                                </svg>
                                            </button>
                                        </div>
                                    )}
                                </td>
                            </tr>
                        ))
                    ) : (
                        <tr>
                            <td colSpan="4">Нет компаний</td>
                        </tr>
                    )}
                </tbody>
            </table>

            <AddPositionsModal
                isOpen={isAddPositionsModalOpen}
                onClose={() => setIsAddPositionsModalOpen(false)}
                onPositionAdded={loadData}
            />

            <EditPositionsModal
                isOpen={isEditPositionsModalOpen}
                onClose={() => setIsEditPositionsModalOpen(false)}
                positionId={positionId}
                onPositionUpdated={loadData}
            />
        </div>
    );
};

export default Positions;