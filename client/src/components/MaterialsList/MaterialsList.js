import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { API_BASE_URL } from '../../api/api';
import './MaterialsList.css';
import NoSubscriptionAvtokratiyaMaterialsModal from '../Modal/AcademyAvtokratiya/NoSubscriptionModal/NoSubscriptionAvtokratiyaMaterialsModal/NoSubscriptionAvtokratiyaMaterialsModal';
import PaymentModal from '../Modal/AcademyAvtokratiya/PaymentModal/PaymentModal';
import Icon from '../UI/Icon/Icon';
import Pagination from '../UI/Pagination/Pagination';

const ITEMS_PER_PAGE = 10;

const MaterialsList = ({ 
    categoryId, 
    categoryName, 
    basePath, 
    icon, 
    selectedTags = [], 
    showOnlyFavorites = false,
    searchQuery = '',
    onFavoritesUpdate
}) => {
    const navigate = useNavigate();
    const [materials, setMaterials] = useState([]);
    const [loading, setLoading] = useState(true);
    const [favoriteMaterials, setFavoriteMaterials] = useState([]);
    const [loadingFavorites, setLoadingFavorites] = useState(new Set());
    const [pagination, setPagination] = useState({
        currentPage: 1,
        totalPages: 1,
        totalItems: 0,
        itemsPerPage: ITEMS_PER_PAGE,
        hasNextPage: false,
        hasPrevPage: false
    });

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [modalType, setModalType] = useState('lesson');
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const [materialsData, setMaterialsData] = useState(null);

    const showSubscriptionModal = (type) => {
        setModalType(type);
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
    };

    // Функция для открытия модального окна оплаты
    const openPaymentModal = () => {
        setIsModalOpen(false); // Закрываем текущее модальное окно
        setIsPaymentModalOpen(true); // Открываем окно оплаты
    };

    // Функция для закрытия модального окна оплаты
    const closePaymentModal = () => {
        setIsPaymentModalOpen(false);
    };

    const handleSubscribe = () => {
        openPaymentModal();
    };

    // Функция склонения месяца
    const getMonthDeclension = (monthNumber) => {
        const months = [
            'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
            'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'
        ];
        return months[monthNumber];
    };

    // Функция форматирования даты
    const formatDate = (dateString) => {
        if (!dateString) return '';
        
        const date = new Date(dateString);
        const day = date.getDate();
        const month = getMonthDeclension(date.getMonth());
        const year = date.getFullYear();
        
        return `${day} ${month} ${year}`;
    };

    // Загрузка избранных материалов
    const loadFavoriteMaterials = useCallback(async () => {
        try {
            const token = localStorage.getItem('token');
            if (!token) return;

            const response = await fetch(`${API_BASE_URL}/user/favorites/materials`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                const data = await response.json();
                if (data.success) {
                    setFavoriteMaterials(data.favoriteMaterials || []);
                }
            }
        } catch (error) {
            console.error('Ошибка загрузки избранных материалов:', error);
        }
    }, []);

    // Загрузка материалов с учетом фильтров
    const loadMaterials = useCallback(async (page = 1) => {
        try {
            setLoading(true);
            const token = localStorage.getItem('token');
            
            let url = `${API_BASE_URL}/materials?page=${page}&limit=${ITEMS_PER_PAGE}`;
            if (categoryId) {
                url += `&category=${categoryId}`;
            }
            if (showOnlyFavorites) {
                url += `&favorites=true`;
            }
            if (selectedTags && selectedTags.length > 0) {
                selectedTags.forEach(tagId => {
                    url += `&tags=${tagId}`;
                });
            }
            if (searchQuery && searchQuery.trim()) {
                url += `&search=${encodeURIComponent(searchQuery.trim())}`;
            }
            
            const response = await fetch(url, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });
            
            const data = await response.json();
            if (data.success) {
                setMaterials(data.materials || []);
                setPagination(data.pagination || {
                    currentPage: page,
                    totalPages: 1,
                    totalItems: 0,
                    itemsPerPage: ITEMS_PER_PAGE,
                    hasNextPage: false,
                    hasPrevPage: false
                });
            } else {
                setMaterials([]);
            }
        } catch (error) {
            console.error('Ошибка загрузки материалов:', error);
        } finally {
            setLoading(false);
        }
    }, [categoryId, showOnlyFavorites, selectedTags, searchQuery]);

    const loadStatsData = useCallback(async () => {
        try {
            const token = localStorage.getItem('token');
            if (!token) return;

            const statsResponse = await fetch(`${API_BASE_URL}/courses/courses-lessons-stats`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });
            
            const statsData = await statsResponse.json();
            
            if (statsData.success) {
                setMaterialsData({
                    totalCourses: statsData.total_courses,
                    totalLessonsAllCourses: statsData.total_lessons
                });
            }
        } catch (error) {
            console.error('Ошибка загрузки статистики:', error);
        }
    }, []);

    // Загружаем материалы при изменении зависимостей
    useEffect(() => {
        loadFavoriteMaterials();
    }, [loadFavoriteMaterials]);

    useEffect(() => {
        loadMaterials(1);
    }, [categoryId, showOnlyFavorites, selectedTags, searchQuery, loadMaterials]);

    useEffect(() => {
        loadStatsData();
    }, [loadStatsData]);

    // Переключение избранного для материала (без перезагрузки списка)
    const toggleFavorite = useCallback(async (materialId, e) => {
        e.stopPropagation();
        
        const isFavorite = favoriteMaterials.includes(materialId);
        
        // Добавляем id в загрузку
        setLoadingFavorites(prev => new Set([...prev, materialId]));
        
        // Оптимистично обновляем состояние избранного
        let updatedFavorites;
        if (isFavorite) {
            updatedFavorites = favoriteMaterials.filter(id => id !== materialId);
        } else {
            updatedFavorites = [...favoriteMaterials, materialId];
        }
        setFavoriteMaterials(updatedFavorites);
        
        // Уведомляем родительский компонент об изменении избранных
        if (onFavoritesUpdate) {
            onFavoritesUpdate(updatedFavorites);
        }
        
        try {
            const token = localStorage.getItem('token');
            
            const response = await fetch(`${API_BASE_URL}/user/favorites/materials/${materialId}`, {
                method: isFavorite ? 'DELETE' : 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (!response.ok) {
                // Если запрос не удался, откатываем изменения
                setFavoriteMaterials(favoriteMaterials);
                if (onFavoritesUpdate) {
                    onFavoritesUpdate(favoriteMaterials);
                }
                console.error('Ошибка обновления избранного');
            }
        } catch (error) {
            // При ошибке откатываем изменения
            setFavoriteMaterials(favoriteMaterials);
            if (onFavoritesUpdate) {
                onFavoritesUpdate(favoriteMaterials);
            }
            console.error('Ошибка обновления избранного:', error);
        } finally {
            // Убираем id из загрузки
            setLoadingFavorites(prev => {
                const newSet = new Set(prev);
                newSet.delete(materialId);
                return newSet;
            });
            
            // Если включен фильтр "только избранные" и мы удалили материал из избранного,
            // перезагружаем список чтобы убрать материал
            if (showOnlyFavorites && isFavorite) {
                loadMaterials(pagination.currentPage);
            }
        }
    }, [favoriteMaterials, showOnlyFavorites, pagination.currentPage, loadMaterials, onFavoritesUpdate]);

    // Обработчик клика по карточке
    const handleCardClick = (material) => {
        if (material.disabled) {
            showSubscriptionModal(categoryName);
            return;
        }
        navigate(`${basePath}/${material.id}`);
    };

    // Обработчик изменения страницы
    const handlePageChange = (page) => {
        loadMaterials(page);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    // Функция проверки: является ли материал новым (дата не старше 14 дней)
    const isMaterialNew = (dateString) => {
        if (!dateString) return false;
        
        const materialDate = new Date(dateString);
        const currentDate = new Date();
        
        materialDate.setHours(0, 0, 0, 0);
        currentDate.setHours(0, 0, 0, 0);
        
        const diffTime = currentDate - materialDate;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        return diffDays >= 0 && diffDays <= 14;
    };

    // Компонент сердечка избранного
    const FavoriteHeart = ({ materialId }) => {
        const isFavorite = favoriteMaterials.includes(materialId);
        const isLoading = loadingFavorites.has(materialId);
        
        return (
            <button 
                className={`favorite-heart ${isFavorite ? 'active' : ''}`}
                onClick={(e) => toggleFavorite(materialId, e)}
                disabled={isLoading}
                aria-label={isFavorite ? 'Удалить из избранного' : 'Добавить в избранное'}
            >
                <img 
                    src={`/images/icons/${isFavorite ? 'favorite_active' : 'favorite_gray'}.svg`}
                    alt={isFavorite ? 'В избранном' : 'Добавить в избранное'}
                    width="36"
                    height="36"
                    className="favorite-icon"
                />
            </button>
        );
    };

    if (loading) {
        return (
            <div className="loading">
                <p>Загрузка материалов...</p>
            </div>
        );
    }

    if (materials.length === 0) {
        return (
            <div className="not-found">
                <p>
                    {searchQuery.trim() || selectedTags.length > 0 || showOnlyFavorites
                        ? 'По вашему запросу ничего не найдено'
                        : 'Материалы не найдены'
                    }
                </p>
            </div>
        );
    }

    return (
        <>
            <div className="materials-list">
                {materials.map((material) => (
                    <div 
                        key={material.id} 
                        className={`material-item ${material.disabled ? 'material-disabled' : ''}`}
                        onClick={() => handleCardClick(material)}
                    >
                        <div className="material-image-container">
                            <Icon url={icon} width={60} height={60}/>
                            {isMaterialNew(material.date) && (
                                <div className="material-new-badge">Новое</div>
                            )}
                        </div>
                        <div className='material-item-information'>
                            <div className="material-item-action">
                                <div className="material-category">
                                    {categoryName || 'Материал'}
                                </div>
                                <FavoriteHeart materialId={material.id} />
                            </div>
                            <div className="material-name">{material.name}</div>
                            <div className="material-description">{material.description}</div>
                            <div className="material-item-info">
                                <div className='material-tags'>
                                    {material.hashtags && material.hashtags
                                        .filter(tag => tag && tag.trim && tag.trim() !== '')
                                        .map((tag, index) => (
                                            <div key={index} className="material-tag">
                                                {typeof tag === 'string' ? tag : tag.name}
                                            </div>
                                        ))
                                    }
                                </div>
                                <div className="material-date">{formatDate(material.date)}</div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {pagination.totalPages > 1 && (
                <Pagination
                    currentPage={pagination.currentPage}
                    totalPages={pagination.totalPages}
                    onPageChange={handlePageChange}
                />
            )}

            <NoSubscriptionAvtokratiyaMaterialsModal 
                isOpen={isModalOpen}
                onClose={closeModal}
                onConfirm={handleSubscribe}
                type={modalType}
                materialsData={materialsData} 
            />

            <PaymentModal 
                isOpen={isPaymentModalOpen}
                onClose={closePaymentModal}
            />
        </>
    );
};

export default MaterialsList;