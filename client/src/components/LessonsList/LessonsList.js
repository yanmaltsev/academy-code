import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { API_BASE_URL } from '../../api/api';
import './LessonsList.css';
import Pagination from '../UI/Pagination/Pagination';

const ITEMS_PER_PAGE = 10;

const LessonsList = ({ categoryId, categoryName, basePath }) => {
    const navigate = useNavigate();
    const [lessons, setLessons] = useState([]);
    const [loading, setLoading] = useState(true);
    const [pagination, setPagination] = useState({
        currentPage: 1,
        totalPages: 1,
        totalItems: 0,
        itemsPerPage: ITEMS_PER_PAGE,
        hasNextPage: false,
        hasPrevPage: false
    });

    const baseUrl = 'https://academy-avtokratiya.storage.yandexcloud.net';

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

    const loadLessons = useCallback(async (page = 1) => {
        try {
            setLoading(true);
            const token = localStorage.getItem('token');
            
            // Формируем URL с категорией и пагинацией
            let url = `${API_BASE_URL}/lessons?page=${page}&limit=${ITEMS_PER_PAGE}`;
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
    }, [categoryId]);

    // Загружаем уроки при изменении категории
    useEffect(() => {
        loadLessons(1);
    }, [categoryId, loadLessons]);

    const handleCardClick = (lesson) => {
        if (lesson.disabled) {
            alert('Этот материал доступен только по подписке. Оформите подписку для полного доступа.');
            return;
        }
        navigate(`${basePath}/${lesson.id}`);
    };

    const handlePageChange = (page) => {
        loadLessons(page);
        window.scrollTo({ top: 0, behavior: 'smooth' });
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
                <p>Материалы не найдены</p>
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
        </>
    );
};

export default LessonsList;