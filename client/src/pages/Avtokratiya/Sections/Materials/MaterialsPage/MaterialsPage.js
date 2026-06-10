import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import Icon from '../../../../../components/UI/Icon/Icon';
import MaterialsList from '../../../../../components/MaterialsList/MaterialsList';
import { API_BASE_URL } from '../../../../../api/api';
import './MaterialsPage.css';

const MaterialsPage = () => {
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
    const [favoriteMaterials, setFavoriteMaterials] = useState([]);
    const [showOnlyFavorites, setShowOnlyFavorites] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchTimeout, setSearchTimeout] = useState(null);

    // Определяем категорию по текущему пути
    const getCategoryFromPath = () => {
        const path = location.pathname;
        
        if (path.includes('/fm')) {
            return 'fm';
        } else if (path.includes('/materials')) {
            return 'materials';
        } else if (path.includes('/books')) {
            return 'books';
        }
        
        return null;
    };

    // Конфигурация категорий
    const getCategoryConfig = () => {
        const category = getCategoryFromPath();
        
        switch(category) {
            case 'fm':
                return {
                    categoryId: '1',
                    categoryName: 'Автократия FM',
                    icon: '/images/icons/avtokratiya_sections/fm.svg',
                    title: 'Автократия FM',
                    basePath: '/avtokratiya/fm',
                    img: '/images/icons/fm_icon.svg'
                };
            case 'materials':
                return {
                    categoryId: '2',
                    categoryName: 'Материалы',
                    icon: '/images/icons/avtokratiya_sections/materials.svg',
                    title: 'Материалы',
                    basePath: '/avtokratiya/materials',
                    img: '/images/icons/material_icon.svg'
                };
            case 'books':
                return {
                    categoryId: '3',
                    categoryName: 'Саммари книг',
                    icon: '/images/icons/avtokratiya_sections/books.svg',
                    title: 'Саммари книг',
                    basePath: '/avtokratiya/books',
                    img: '/images/icons/book_icon.svg'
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

    // Загружаем теги и избранное при монтировании
    useEffect(() => {
        loadTags();
        loadFavoriteMaterials();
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
            // Поиск будет обработан в MaterialsList через проп searchQuery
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

    // Обновление избранных после действий в MaterialsList
    const handleFavoritesUpdate = (updatedFavorites) => {
        setFavoriteMaterials(updatedFavorites);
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
                            <div className="materials-filters">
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

                <MaterialsList 
                    categoryId={config.categoryId}
                    categoryName={config.categoryName}
                    basePath={config.basePath}
                    icon={config.img}
                    selectedTags={selectedTags}
                    showOnlyFavorites={showOnlyFavorites}
                    searchQuery={searchQuery}
                    onFavoritesUpdate={handleFavoritesUpdate}
                />
            </div>
        </div>
    );
};

export default MaterialsPage;