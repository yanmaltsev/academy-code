import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import Icon from '../../../../../components/UI/Icon/Icon';
import LessonsList from '../../../../../components/LessonsList/LessonsList';
import { API_BASE_URL } from '../../../../../api/api';
import './LessonsPage.css';

const LessonsPage = () => {
    const navigate = useNavigate();
    const location = useLocation();

    const userData = localStorage.getItem('user');
    const token = localStorage.getItem('token');
    
    if (!userData || !token){
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = "/";
    }
    if (token){
        const payload = JSON.parse(atob(token.split('.')[1]));
        const expiryDate = new Date(payload.exp * 1000);
        const currentDate = new Date();
        
        if (currentDate > expiryDate) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = "/";
        }
    }

    // Состояния для фильтров
    const [tags, setTags] = useState([]);
    const [selectedTags, setSelectedTags] = useState([]);
    const [favoriteLessons, setFavoriteLessons] = useState([]);
    const [showOnlyFavorites, setShowOnlyFavorites] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchTimeout, setSearchTimeout] = useState(null);

    // Определяем категорию по текущему пути
    const getCategoryFromPath = () => {
        const path = location.pathname;
        
        if (path.includes('/masterclass')) {
            return 'masterclass';
        } else if (path.includes('/live')) {
            return 'live';
        } else if (path.includes('/analysis')) {
            return 'analysis';
        } else if (path.includes('/lectures')) {
            return 'lectures';
        }
        
        return null;
    };

    // Конфигурация категорий
    const getCategoryConfig = () => {
        const category = getCategoryFromPath();
        
        switch(category) {
            case 'masterclass':
                return {
                    categoryId: '2',
                    categoryName: 'Мастер-класс',
                    icon: '/images/icons/avtokratiya_sections/masterclass.svg',
                    title: 'Мастер-классы',
                    basePath: '/avtokratiya/masterclass'
                };
            case 'live':
                return {
                    categoryId: '3',
                    categoryName: 'Прямой эфир',
                    icon: '/images/icons/avtokratiya_sections/live.svg',
                    title: 'Прямые эфиры',
                    basePath: '/avtokratiya/live'
                };
            case 'analysis':
                return {
                    categoryId: '4',
                    categoryName: 'Разбор',
                    icon: '/images/icons/avtokratiya_sections/analysis.svg',
                    title: 'Разборы',
                    basePath: '/avtokratiya/analysis'
                };
            case 'lectures':
                return {
                    categoryId: '5',
                    categoryName: 'Лекция',
                    icon: '/images/icons/avtokratiya_sections/lectures.svg',
                    title: 'Лекции',
                    basePath: '/avtokratiya/lectures'
                };
        }
    };

    const config = getCategoryConfig();
    document.title = config.title + ' | Автократия';

    // Загрузка тегов
    const loadTags = useCallback(async () => {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`${API_BASE_URL}/platform/tags`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            const data = await response.json();
            
            if (data.success) {
                setTags(data.tags);
            }
        } catch (error) {
            console.error('Ошибка загрузки тегов:', error);
        }
    }, []);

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

    // Загружаем теги и избранное при монтировании
    useEffect(() => {
        loadTags();
        loadFavoriteLessons();
    }, []);

    // Сбрасываем фильтры при смене категории
    useEffect(() => {
        setSelectedTags([]);
        setShowOnlyFavorites(false);
        setSearchQuery('');
    }, [location.pathname]);

    const handleBack = () => {
        navigate('/avtokratiya');
    };

    const handleTagClick = (tagId) => {
        setSelectedTags(prev => 
            prev.includes(tagId) 
                ? prev.filter(id => id !== tagId)
                : [...prev, tagId]
        );
    };

    const handleFavoriteFilter = () => {
        setShowOnlyFavorites(prev => !prev);
    };

    // Обработчик поиска с debounce
    const handleSearchChange = (e) => {
        const value = e.target.value;
        setSearchQuery(value);
        
        if (searchTimeout) {
            clearTimeout(searchTimeout);
        }
        
        const timeout = setTimeout(() => {
            // Поиск будет обработан в LessonsList через проп searchQuery
        }, 500);
        
        setSearchTimeout(timeout);
    };

    // Очистка таймаута при размонтировании
    useEffect(() => {
        return () => {
            if (searchTimeout) {
                clearTimeout(searchTimeout);
            }
        };
    }, [searchTimeout]);

    // Обновление избранных после действий в LessonsList
    const handleFavoritesUpdate = (updatedFavorites) => {
        setFavoriteLessons(updatedFavorites);
    };

    return (
        <div className="page">
            <div className="container">
                <div className="header-page">
                    <div className='back-section' onClick={handleBack}>
                        <Icon url='/images/icons/arrow_back.svg' width={5} height={10} />
                        <span className="back-navigation__text">Назад</span>
                    </div>
                    <div className='header-top'>
                        <div className="header-left">
                            <Icon url={config.icon} width="42px" height="42px"/>
                            <h1 className="h1">{config.title}</h1>
                        </div>
                        <div className='header-right'>
                            <div className="search-input-wrapper">
                                <span className="search-prefix">
                                    <Icon url='/images/icons/search.svg' width="20px" height="20px"/>
                                </span>
                                <input
                                    type="text"
                                    placeholder="Поиск..."
                                    value={searchQuery}
                                    onChange={handleSearchChange}
                                    className="form-input"
                                />
                            </div>
                            <div className="lessons-filters">
                                <div className="favorite-filter">
                                    <button 
                                        className={`favorite-toggle-btn ${showOnlyFavorites ? 'active' : ''}`}
                                        onClick={handleFavoriteFilter}
                                    >
                                        <img 
                                            src="/images/icons/heart_gray.svg" 
                                            alt="Избранное"
                                            className="heart-icon"
                                            width="20" 
                                            height="17"
                                        />
                                        <span>Избранные</span>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {tags.length > 0 && (
                    <div className="tags-section">
                        {tags.map((tag) => (
                            <button
                                key={tag.id}
                                className={`tag-btn ${selectedTags.includes(tag.id) ? 'active' : ''}`}
                                onClick={() => handleTagClick(tag.id)}
                            >
                                {tag.name}
                            </button>
                        ))}
                    </div>
                )}

                <LessonsList 
                    categoryId={config.categoryId}
                    categoryName={config.categoryName}
                    basePath={config.basePath}
                    selectedTags={selectedTags}
                    showOnlyFavorites={showOnlyFavorites}
                    searchQuery={searchQuery}
                    onFavoritesUpdate={handleFavoritesUpdate}
                />
            </div>
        </div>
    );
};

export default LessonsPage;