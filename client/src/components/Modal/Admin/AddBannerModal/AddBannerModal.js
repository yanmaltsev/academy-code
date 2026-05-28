import React, { useEffect, useState, useCallback } from 'react';
import '../AddPositionsModal/AddPositionsModal.css';
import Icon from '../../../UI/Icon/Icon';
import { adminFetch } from '../../../../api/adminFetch';
import { toast } from 'sonner';

const AddBannerModal = ({ isOpen, onClose, onBannerAdded }) => {
    const [name, setName] = useState('');
    const [screen, setScreen] = useState('pc');
    const [positions, setPositions] = useState([]);
    const [selectedPositionIds, setSelectedPositionIds] = useState([]);
    const [image, setImage] = useState(null);
    const [loading, setLoading] = useState(true);
    const token = localStorage.getItem('adminToken');

    const loadData = useCallback(async () => {
        setLoading(true);
        try {
            const res = await adminFetch('http://localhost:5000/api/admin/getPositions', {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });
            const data = await res.json();
            if (data.success) {
                setPositions(Array.isArray(data.requests) ? data.requests : []);
            }
        } catch (e) {
            console.error('Ошибка при загрузке должностей:', e);
        } finally {
            setLoading(false);
        }
    }, [token]);

    useEffect(() => {
        if (!isOpen) return;
        loadData();
    }, [isOpen, loadData]);

    const resetForm = () => {
        setName('');
        setScreen('pc');
        setSelectedPositionIds([]);
        setImage(null);
    };

    const handlePositionChange = (positionId) => {
        setSelectedPositionIds((prev) =>
            prev.includes(positionId) ? prev.filter((id) => id !== positionId) : [...prev, positionId]
        );
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!image) {
            toast.error('Выберите изображение баннера');
            return;
        }

        try {
            const formData = new FormData();
            formData.append('name', name);
            formData.append('screen', screen);
            formData.append('positions', JSON.stringify(selectedPositionIds));
            formData.append('image', image);

            const response = await adminFetch('http://localhost:5000/api/admin/banners/add', {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${token}`,
                },
                body: formData,
            });
            const data = await response.json();

            if (!response.ok || !data.success) {
                toast.error('Ошибка', { description: data.message });
                return;
            }

            toast.success('Баннер успешно добавлен');
            resetForm();
            if (onBannerAdded) onBannerAdded();
            onClose();
        } catch (err) {
            console.error('Ошибка:', err);
        }
    };

    const handleClose = () => {
        resetForm();
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div className="modal-overlay" onMouseDown={handleClose}>
            <div className="modal-content" onMouseDown={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h2 className="modal-title">Добавить баннер</h2>
                    <button className="close-button" onClick={handleClose}>
                        <Icon width="30px" height="30px" url="/images/icons/close.svg" />
                    </button>
                </div>

                <div className="modal-body">
                    {loading ? (
                        <div className="adminLoading">Загрузка...</div>
                    ) : (
                        <form onSubmit={handleSubmit}>
                            <div className="form-group">
                                <label className="input-label">Название</label>
                                <input
                                    className="form-input"
                                    type="text"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label className="input-label">Экран</label>
                                <select
                                    className="form-input"
                                    value={screen}
                                    onChange={(e) => setScreen(e.target.value)}
                                >
                                    <option value="pc">ПК</option>
                                    <option value="phone">Телефон</option>
                                </select>
                            </div>

                            <div className="form-group">
                                <label className="input-label">Должности</label>
                                {positions.map((p) => (
                                    <div className="checkbox-line" key={p.id}>
                                        <input
                                            type="checkbox"
                                            checked={selectedPositionIds.includes(p.id)}
                                            onChange={() => handlePositionChange(p.id)}
                                        />
                                        <p>{p.ru_name}</p>
                                    </div>
                                ))}
                            </div>

                            <div className="form-group">
                                <label className="input-label">Изображение</label>
                                <input
                                    className="form-input"
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => setImage(e.target.files[0])}
                                    required
                                />
                            </div>

                            <button className="admin-button" type="submit">
                                Добавить
                            </button>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AddBannerModal;
