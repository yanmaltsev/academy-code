import React, { useEffect, useState, useCallback } from 'react';
import './Banners.css';
import { adminFetch } from '../../api/adminFetch';
import AddBannerModal from '../../components/Modal/Admin/AddBannerModal/AddBannerModal';
import EditBannerModal from '../../components/Modal/Admin/EditBannerModal/EditBannerModal';
import { toast } from 'sonner';

const imageBaseUrl = 'https://academy-avtokratiya.storage.yandexcloud.net';

const Banners = () => {
    const [banners, setBanners] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isAddOpen, setIsAddOpen] = useState(false);
    const [isEditOpen, setIsEditOpen] = useState(false);
    const [bannerId, setBannerId] = useState(null);
    const [imageCacheKey, setImageCacheKey] = useState(Date.now());

    const loadData = useCallback(async () => {
        const token = localStorage.getItem('adminToken');
        setLoading(true);

        try {
            const res = await adminFetch('http://localhost:5000/api/admin/banners/get', {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });
            const data = await res.json();

            if (data.success) {
                setBanners(Array.isArray(data.requests) ? data.requests : []);
                setImageCacheKey(Date.now());
            }
        } catch (e) {
            console.error('Ошибка при загрузке баннеров:', e);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const deleteBanner = async (id) => {
        if (!window.confirm('Удалить баннер?')) {
            return;
        }

        const token = localStorage.getItem('adminToken');
        try {
            const response = await adminFetch('http://localhost:5000/api/admin/banners/delete', {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ id }),
            });
            const data = await response.json();

            if (!response.ok || !data.success) {
                toast.error('Ошибка', { description: data.message });
                return;
            }

            toast.success('Баннер успешно удалён');
            loadData();
        } catch (err) {
            console.error('Ошибка:', err);
        }
    };

    if (loading) return <div className="adminLoading">Загрузка...</div>;

    return (
        <div className="admin-content-gap">
            <div className="top-flex">
                <button className="admin-button" onClick={() => setIsAddOpen(true)}>
                    Добавить
                </button>
            </div>

            <table className="adminTable">
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Изображение</th>
                        <th>Название</th>
                        <th>Экран</th>
                        <th>Должности</th>
                        <th></th>
                    </tr>
                </thead>
                <tbody>
                    {banners.length > 0 ? (
                        banners.map((banner) => (
                            <tr key={banner.id}>
                                <td>{banner.id}</td>
                                <td>
                                    <img
                                        className="table-banner-image"
                                        src={`${imageBaseUrl}/banners/${banner.id}.png?t=${imageCacheKey}`}
                                        alt=""
                                        onError={(e) => {
                                            e.target.onerror = null;
                                            e.target.src = '/images/logo_dark1.png';
                                        }}
                                    />
                                </td>
                                <td>{banner.name}</td>
                                <td>{banner.screen === 'phone' ? 'Телефон' : 'ПК'}</td>
                                <td>{banner.positions?.length ? banner.positions.join(', ') : '-'}</td>
                                <td>
                                    <div className="edit-cell">
                                        <button
                                            className="admin-button"
                                            onClick={() => {
                                                setBannerId(banner.id);
                                                setIsEditOpen(true);
                                            }}
                                        >
                                            Редактировать
                                        </button>
                                        <button className="admin-button" onClick={() => deleteBanner(banner.id)}>
                                            Удалить
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))
                    ) : (
                        <tr>
                            <td colSpan="6">Баннеров нет</td>
                        </tr>
                    )}
                </tbody>
            </table>

            <AddBannerModal
                isOpen={isAddOpen}
                onClose={() => setIsAddOpen(false)}
                onBannerAdded={loadData}
            />

            <EditBannerModal
                isOpen={isEditOpen}
                onClose={() => setIsEditOpen(false)}
                bannerId={bannerId}
                onBannerUpdated={loadData}
            />
        </div>
    );
};

export default Banners;
