import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { API_BASE_URL } from '../../api/api';
import './MaterialsList.css';
import Icon from '../UI/Icon/Icon';
import Pagination from '../UI/Pagination/Pagination';

const ITEMS_PER_PAGE = 10;

const MaterialsList = ({ categoryId, categoryName, basePath, icon }) => {
    const navigate = useNavigate();
    const [materials, setMaterials] = useState([]);
    const [loading, setLoading] = useState(true);
    const [pagination, setPagination] = useState({
        currentPage: 1,
        totalPages: 1,
        totalItems: 0,
        itemsPerPage: ITEMS_PER_PAGE,
        hasNextPage: false,
        hasPrevPage: false
    });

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

    const loadMaterials = useCallback(async (page = 1) => {
        try {
            setLoading(true);
            const token = localStorage.getItem('token');
            
            let url = `${API_BASE_URL}/materials?page=${page}&limit=${ITEMS_PER_PAGE}`;
            if (categoryId) {
                url += `&category=${categoryId}`;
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
    }, [categoryId]);

    // Загружаем материалы при изменении категории или страницы
    useEffect(() => {
        loadMaterials(1);
    }, [categoryId]);

    const handleCardClick = (material) => {
        if (material.disabled) {
            alert('Этот материал доступен только по подписке. Оформите подписку для полного доступа.');
            return;
        }
        navigate(`${basePath}/${material.id}`);
    };

    const handlePageChange = (page) => {
        loadMaterials(page);
        // Прокрутка к началу списка
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    // Функция проверки: является ли урок новым (дата не старше 10 дней)
    const isLessonNew = (dateString) => {
        if (!dateString) return false;
        
        const lessonDate = new Date(dateString);
        const currentDate = new Date();
        
        // Обнуляем время для корректного сравнения только по датам
        lessonDate.setHours(0, 0, 0, 0);
        currentDate.setHours(0, 0, 0, 0);
        
        const diffTime = currentDate - lessonDate;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        // Если разница в днях от 0 до 10 включительно — показываем метку "Новое"
        return diffDays >= 0 && diffDays <= 10;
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
                <p>Материалы не найдены</p>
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
                        </div>
                        <div className='material-item-information'>
                            <div className="material-item-action">
                                <div className="material-category">
                                    {categoryName || 'Материал'}
                                </div>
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
        </>
    );
};

export default MaterialsList;