import React, { useEffect, useState, useCallback } from 'react';
import '../AddPositionsModal/AddPositionsModal.css';
import './EditBannerModal.css';
import Icon from '../../../UI/Icon/Icon';
import { adminFetch } from '../../../../api/adminFetch';
import { toast } from 'sonner';

const imageBaseUrl = 'https://academy-avtokratiya.storage.yandexcloud.net';

const EditBannerModal = ({ isOpen, onClose, bannerId, onBannerUpdated }) => {
    const [name, setName] = useState('');
    const [screen, setScreen] = useState('pc');
    const [positions, setPositions] = useState([]);
    const [selectedPositionIds, setSelectedPositionIds] = useState([]);
    const [image, setImage] = useState(null);
    const [loading, setLoading] = useState(true);
    const [imageCacheKey, setImageCacheKey] = useState(Date.now());
    const token = localStorage.getItem('adminToken');

    const loadData = useCallback(async () => {
        if (!bannerId) return;
        setLoading(true);
        try {
            const [positionsRes, bannerRes] = await Promise.all([
                adminFetch('http://localhost:5000/api/admin/getPositions', {
                    headers: { Authorization: `Bearer ${token}` },
                }),
                adminFetch(`http://localhost:5000/api/admin/banners/get?id=${bannerId}`, {
                    headers: { Authorization: `Bearer ${token}` },
                }),
            ]);

            const positionsData = await positionsRes.json();
            const bannerData = await bannerRes.json();

            if (positionsData.success) {
                setPositions(Array.isArray(positionsData.requests) ? positionsData.requests : []);
            }

            if (bannerData.success) {
                const banner = bannerData.requests;
                setName(banner.name || '');
                setScreen(banner.screen || 'pc');
                setSelectedPositionIds(Array.isArray(banner.position_ids) ? banner.position_ids : []);
                setImage(null);
                setImageCacheKey(Date.now());
            }
        } catch (e) {
            console.error('Ошибка при загрузке баннера:', e);
        } finally {
            setLoading(false);
        }
    }, [bannerId, token]);

    useEffect(() => {
        if (!isOpen || !bannerId) return;
        loadData();
    }, [isOpen, bannerId, loadData]);

    const handlePositionChange = (positionId) => {
        setSelectedPositionIds((prev) =>
            prev.includes(positionId) ? prev.filter((id) => id !== positionId) : [...prev, positionId]
        );
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const formData = new FormData();
            formData.append('id', bannerId);
            formData.append('name', name);
            formData.append('screen', screen);
            formData.append('positions', JSON.stringify(selectedPositionIds));
            if (image) formData.append('image', image);

            const response = await adminFetch('http://localhost:5000/api/admin/banners/edit', {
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

            toast.success('Баннер успешно обновлён');
            if (onBannerUpdated) onBannerUpdated();
            onClose();
        } catch (err) {
            console.error('Ошибка:', err);
        }
    };

    const handleClose = () => {
        setImage(null);
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div className="modal-overlay" onMouseDown={handleClose}>
            <div className="modal-content" onMouseDown={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h2 className="modal-title">Редактировать баннер</h2>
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
                                <label className="input-label">Текущее изображение</label>
                                <img
                                    className="banner-edit-preview"
                                    src={`${imageBaseUrl}/banners/${bannerId}.png?t=${imageCacheKey}`}
                                    alt=""
                                    onError={(e) => {
                                        e.target.onerror = null;
                                        e.target.src = '/images/logo_dark1.png';
                                    }}
                                />
                            </div>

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
                                <label className="input-label">Новое изображение</label>
                                <input
                                    className="form-input"
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => setImage(e.target.files[0])}
                                />
                            </div>

                            <button className="admin-button" type="submit">
                                Сохранить
                            </button>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
};

export default EditBannerModal;
