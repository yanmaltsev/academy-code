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
                                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                                                <path d="M12.146.146a.5.5 0 0 1 .708 0l3 3a.5.5 0 0 1 0 .708l-10 10a.5.5 0 0 1-.168.11l-5 2a.5.5 0 0 1-.65-.65l2-5a.5.5 0 0 1 .11-.168zM11.207 2.5 13.5 4.793 14.793 3.5 12.5 1.207zm1.586 3L10.5 3.207 4 9.707V10h.5a.5.5 0 0 1 .5.5v.5h.5a.5.5 0 0 1 .5.5v.5h.293zm-9.761 5.175-.106.106-1.528 3.821 3.821-1.528.106-.106A.5.5 0 0 1 5 12.5V12h-.5a.5.5 0 0 1-.5-.5V11h-.5a.5.5 0 0 1-.468-.325"/>
                                            </svg>
                                        </button>
                                        <button className="admin-button" onClick={() => deleteBanner(banner.id)}>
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
