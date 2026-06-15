import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { API_BASE_URL } from '../../api/api';
import './LessonsList.css';
import Pagination from '../UI/Pagination/Pagination';
import NoSubscriptionAvtokratiyaMaterialsModal from '../Modal/AcademyAvtokratiya/NoSubscriptionModal/NoSubscriptionAvtokratiyaMaterialsModal/NoSubscriptionAvtokratiyaMaterialsModal';
import PaymentModal from '../Modal/AcademyAvtokratiya/PaymentModal/PaymentModal';

const ITEMS_PER_PAGE = 10;

const LessonsList = ({ 
    categoryId, 
    categoryName, 
    basePath, 
    selectedTags = [], 
    showOnlyFavorites = false,
    searchQuery = '',
    onFavoritesUpdate
}) => {
    const navigate = useNavigate();
    const [lessons, setLessons] = useState([]);
    const [loading, setLoading] = useState(true);
    const [favoriteLessons, setFavoriteLessons] = useState([]);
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

    const baseUrl = 'https://academy-avtokratiya.storage.yandexcloud.net';

    // Функция склонения месяца
    const getMonthDeclension = (monthNumber) => {
        const months = [
            'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
            'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'
        ];
        return months[monthNumber];
    };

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

    // Функция форматирования даты
    const formatDate = (dateString) => {
        if (!dateString) return '';
        
        const date = new Date(dateString);
        const day = date.getDate();
        const month = getMonthDeclension(date.getMonth());
        const year = date.getFullYear();
        
        return `${day} ${month} ${year}`;
    };

    // Функция проверки: является ли урок новым (дата не старше 14 дней)
    const isLessonNew = (dateString) => {
        if (!dateString) return false;
        
        const lessonDate = new Date(dateString);
        const currentDate = new Date();
        
        lessonDate.setHours(0, 0, 0, 0);
        currentDate.setHours(0, 0, 0, 0);
        
        const diffTime = currentDate - lessonDate;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        return diffDays >= 0 && diffDays <= 14;
    };

    // Загрузка избранных уроков
    const loadFavoriteLessons = useCallback(async () => {
        try {
            const token = localStorage.getItem('token');
            if (!token) return;

            const response = await fetch(`${API_BASE_URL}/user/favorites/lessons`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                const data = await response.json();
                if (data.success) {
                    setFavoriteLessons(data.favoriteLessons || []);
                }
            }
        } catch (error) {
            console.error('Ошибка загрузки избранных уроков:', error);
        }
    }, []);

    // Загрузка уроков с учетом фильтров
    const loadLessons = useCallback(async (page = 1) => {
        try {
            setLoading(true);
            const token = localStorage.getItem('token');
            
            let url = `${API_BASE_URL}/lessons?page=${page}&limit=${ITEMS_PER_PAGE}`;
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
                setLessons(data.lessons || []);
                setPagination(data.pagination || {
                    currentPage: page,
                    totalPages: 1,
                    totalItems: 0,
                    itemsPerPage: ITEMS_PER_PAGE,
                    hasNextPage: false,
                    hasPrevPage: false
                });
            } else {
                setLessons([]);
            }
        } catch (error) {
            console.error('Ошибка загрузки уроков:', error);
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

    // Загружаем избранное при монтировании
    useEffect(() => {
        loadFavoriteLessons();
    }, [loadFavoriteLessons]);

    // Загружаем уроки при изменении зависимостей
    useEffect(() => {
        loadLessons(1);
    }, [categoryId, showOnlyFavorites, selectedTags, searchQuery, loadLessons]);

    useEffect(() => {
        loadStatsData();
    }, [loadStatsData]);

    // Переключение избранного для урока (без перезагрузки списка)
    const toggleFavorite = useCallback(async (lessonId, e) => {
        e.stopPropagation();
        
        const isFavorite = favoriteLessons.includes(lessonId);
        
        // Добавляем id в загрузку
        setLoadingFavorites(prev => new Set([...prev, lessonId]));
        
        // Оптимистично обновляем состояние избранного
        let updatedFavorites;
        if (isFavorite) {
            updatedFavorites = favoriteLessons.filter(id => id !== lessonId);
        } else {
            updatedFavorites = [...favoriteLessons, lessonId];
        }
        setFavoriteLessons(updatedFavorites);
        
        // Уведомляем родительский компонент об изменении избранных
        if (onFavoritesUpdate) {
            onFavoritesUpdate(updatedFavorites);
        }
        
        try {
            const token = localStorage.getItem('token');
            
            const response = await fetch(`${API_BASE_URL}/user/favorites/lessons/${lessonId}`, {
                method: isFavorite ? 'DELETE' : 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (!response.ok) {
                // Если запрос не удался, откатываем изменения
                setFavoriteLessons(favoriteLessons);
                if (onFavoritesUpdate) {
                    onFavoritesUpdate(favoriteLessons);
                }
                console.error('Ошибка обновления избранного');
            }
        } catch (error) {
            // При ошибке откатываем изменения
            setFavoriteLessons(favoriteLessons);
            if (onFavoritesUpdate) {
                onFavoritesUpdate(favoriteLessons);
            }
            console.error('Ошибка обновления избранного:', error);
        } finally {
            // Убираем id из загрузки
            setLoadingFavorites(prev => {
                const newSet = new Set(prev);
                newSet.delete(lessonId);
                return newSet;
            });
            
            // Если включен фильтр "только избранные" и мы удалили урок из избранного,
            // перезагружаем список чтобы убрать урок
            if (showOnlyFavorites && isFavorite) {
                loadLessons(pagination.currentPage);
            }
        }
    }, [favoriteLessons, showOnlyFavorites, pagination.currentPage, loadLessons, onFavoritesUpdate]);

    const handleCardClick = (lesson) => {
        if (lesson.disabled) {
            showSubscriptionModal(categoryName);
            return;
        }
        navigate(`${basePath}/${lesson.id}`);
    };

    const handlePageChange = (page) => {
        loadLessons(page);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    // Компонент сердечка избранного
    const FavoriteHeart = ({ lessonId }) => {
        const isFavorite = favoriteLessons.includes(lessonId);
        const isLoading = loadingFavorites.has(lessonId);
        
        return (
            <button 
                className={`favorite-heart ${isFavorite ? 'active' : ''}`}
                onClick={(e) => toggleFavorite(lessonId, e)}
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

    if (lessons.length === 0) {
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
            <div className="lessons-list">
                {lessons.map((lesson) => (
                    <div 
                        key={lesson.id} 
                        className={`lesson-item ${lesson.disabled ? 'lesson-disabled' : ''}`}
                        onClick={() => handleCardClick(lesson)}
                    >
                        <div className="lesson-image-container">
                            {isLessonNew(lesson.date) && (
                                <div className="lesson-new">Новое</div>
                            )}
                            <img 
                                src={`${baseUrl}/lessons/${lesson.id}.png`}
                                alt={lesson.name}
                                className="lesson-image"
                                onError={(e) => {
                                    e.target.style.display = 'none';
                                }}
                            />
                        </div>
                        <div className='lesson-item-information'>
                            <div className="lesson-item-action">
                                <div className="lesson-category">
                                    {categoryName || 'Урок'}
                                </div>
                                <FavoriteHeart lessonId={lesson.id} />
                            </div>
                            <div className="lesson-name">{lesson.name}</div>
                            <div className="lesson-description">{lesson.description}</div>
                            <div className="lesson-item-info">
                                <div className='lesson-tags'>
                                    {lesson.hashtags && lesson.hashtags
                                        .filter(tag => tag && tag.trim && tag.trim() !== '')
                                        .map((tag, index) => (
                                            <div key={index} className="lesson-tag">
                                                {typeof tag === 'string' ? tag : tag.name}
                                            </div>
                                        ))
                                    }
                                </div>
                                <div className="lesson-date">{formatDate(lesson.date)}</div>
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

export default LessonsList;