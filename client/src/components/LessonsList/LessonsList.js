import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { API_BASE_URL } from '../../api/api';
import './LessonsList.css';

const LessonsList = ({ categoryId, categoryName, basePath }) => {
    const navigate = useNavigate();
    const [lessons, setLessons] = useState([]);
    const [loading, setLoading] = useState(true);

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

    useEffect(() => {
        const loadLessons = async () => {
            try {
                setLoading(true);
                const token = localStorage.getItem('token');
                
                // Формируем URL с категорией
                let url = `${API_BASE_URL}/lessons`;
                if (categoryId) {
                    url += `?category=${categoryId}`;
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
                } else {
                    setLessons([]);
                }
            } catch (error) {
                console.error('Ошибка загрузки уроков:', error);
            } finally {
                setLoading(false);
            }
        };

        loadLessons();
    }, [categoryId]);

    const handleCardClick = (lessonId) => {
        navigate(`${basePath}/${lessonId}`);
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
        <div className="lessons-list">
            {lessons.map((lesson) => (
                <div 
                    key={lesson.id} 
                    className="lesson-item"
                    onClick={() => handleCardClick(lesson.id)}
                >
                    <img 
                        src={`${baseUrl}/lessons/${lesson.id}.png`}
                        alt={lesson.name}
                        className="lesson-image"
                        onError={(e) => {
                            e.target.style.display = 'none';
                        }}
                    />
                    <div className='lesson-item-information'>
                        <div className="lesson-item-action">
                            <div className="lesson-category">
                                {categoryName || 'Урок'}
                            </div>
                        </div>
                        <div className="lesson-name">{lesson.name}</div>
                        <div className="lesson-description">{lesson.description}</div>
                        <div className="lesson-item-info">
                            <div></div>
                            <div className="lesson-date">{formatDate(lesson.date)}</div>
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
};

export default LessonsList;