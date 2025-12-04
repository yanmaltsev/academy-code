import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Layout from '../components/common/Layout/Layout';
import './LessonPage.css';

const LessonPage = () => {
    const navigate = useNavigate();
    const { lessonId } = useParams();
    const [lesson, setLesson] = useState(null);
    const [loading, setLoading] = useState(true);
    const progressRecordedRef = useRef(false);
    const timeoutRef = useRef(null);

    useEffect(() => {
        const loadLesson = async (id) => {
            try {
                const token = localStorage.getItem('token');
                const response = await fetch(`http://localhost:5000/api/lessons/${id}`, {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    }
                });
                const data = await response.json();
                if (data.success) {
                    setLesson(data.lesson);  
                    
                    // Сбрасываем флаг при загрузке нового урока
                    progressRecordedRef.current = false;
                    
                    // Очищаем предыдущий таймаут
                    if (timeoutRef.current) {
                        clearTimeout(timeoutRef.current);
                    }
                    
                    // Записываем прогресс для видео и файлов
                    if ((data.lesson.type === 1 || data.lesson.type === 2) && !progressRecordedRef.current) {
                        timeoutRef.current = setTimeout(() => {
                            recordLessonProgress(id, data.lesson.type);
                        }, 60000);
                    }
                } else {
                    console.error('Ошибка загрузки урока:', data.message);
                }
            } catch (error) {
                console.error('Ошибка загрузки урока:', error);
            } finally {
                setLoading(false);
            }
        };
        
        if (lessonId) {
            loadLesson(lessonId);
        }
        
        // Очистка при размонтировании
        return () => {
            if (timeoutRef.current) {
                clearTimeout(timeoutRef.current);
            }
        };
    }, [lessonId]);

    const recordLessonProgress = async (id, type) => {
        // Защита от повторных вызовов
        if (progressRecordedRef.current) {
            return;
        }
        
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`http://localhost:5000/api/lessons/${id}/progress`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    type: type
                })
            });
            const data = await response.json();
            if (data.success) {
                console.log('Прогресс урока записан:', data.progress);
                progressRecordedRef.current = true; // Устанавливаем флаг
            } else {
                console.error('Ошибка записи прогресса:', data.message);
            }
        } catch (error) {
            console.error('Ошибка записи прогресса:', error);
        }
    };

    const handleBack = () => {
        navigate(-1);
    };

    // Функция для преобразования ссылки Rutube
    const getRutubeEmbedUrl = (url) => {
        if (!url) return '';
        try {
            // Если это уже embed ссылка, возвращаем как есть
            if (url.includes('/play/embed/')) {
                return url;
            }
            // Преобразуем обычную ссылку в embed
            if (url.includes('rutube.ru')) {
                // Заменяем /video/private/ на /play/embed/
                let embedUrl = url.replace('/video/private/', '/play/embed/');
                return embedUrl;
            }
        } catch (error) {
            console.error('Ошибка преобразования ссылки Rutube:', error);
            return url;
        }
    };

    const renderLessonContent = () => {
        if (!lesson) return null;
        switch (lesson.type) {
            case 1: // Видео
                const videoUrl = getRutubeEmbedUrl(lesson.link) + '&skinColor=039866';
                return (
                    <div className="lesson-container">
                        <iframe
                        src={videoUrl}
                        style={{ border: 'none' }}
                        allow="clipboard-write; autoplay"
                        allowFullScreen
                        title={lesson.name}
                        className="lesson-video"
                        ></iframe>
                    </div>
                );
            case 2: // Файл (Google Docs)
                return (
                    <div className="lesson-container">
                        <iframe
                        src={getGoogleDocsEmbedUrl(lesson.link)}
                        width="100%"
                        height="600"
                        style={{ border: 'none' }}
                        title={lesson.name}
                        className="lesson-document"
                        ></iframe>
                    </div>
                );
            default:
                return (
                    <div className="unknown-type">
                        Неизвестный тип урока
                    </div>
                );
        }
    };

    // Функция для преобразования ссылки Google Docs в embed URL
    const getGoogleDocsEmbedUrl = (url) => {
        if (!url) return '';
        // Если это уже embed ссылка, возвращаем как есть
        if (url.includes('/embed')) {
            return url;
        }
        // Преобразуем обычную ссылку в embed
        try {
            const urlObj = new URL(url);
            const pathParts = urlObj.pathname.split('/');
            // Для Google Docs
            if (url.includes('docs.google.com')) {
                if (url.includes('/document/')) {
                    // Document
                    const docId = pathParts[3];
                    return `https://docs.google.com/document/d/${docId}/preview`;
                } else if (url.includes('/presentation/')) {
                    // Presentation
                    const presId = pathParts[3];
                    return `https://docs.google.com/presentation/d/${presId}/embed`;
                } else if (url.includes('/spreadsheets/')) {
                    // Spreadsheet
                    const sheetId = pathParts[3];
                    return `https://docs.google.com/spreadsheets/d/${sheetId}/preview`;
                }
            }
            if (url.includes('drive.google.com') && url.includes('/file/d/')) {
                const fileId = pathParts[3];
                return `https://drive.google.com/file/d/${fileId}/preview`;
            }
            return url;
        } catch (error) {
            console.error('Ошибка преобразования ссылки:', error);
            return url;
        }
    };

    if (loading) {
        return (
            <Layout>
                <div className="page">
                    <div className="container">
                        <div className="loading">Загрузка урока...</div>
                    </div>
                </div>
            </Layout>
        );
    }

    if (!lesson) {
        return (
            <Layout>
                <div className="page">
                    <div className="container">
                        <div className="not-found">Урок не найден</div>
                    </div>
                </div>
            </Layout>
        );
    }

    return (
        <Layout>
            <div className="page">
                <div className="container">
                    {/* Шапка страницы */}
                    <div className="header-page">
                        <div className="header-left">
                            <button className="button button-white" onClick={handleBack}>Назад</button>
                            <h1 className="h1">{lesson.name}</h1>
                        </div>
                    </div>

                    {/* Контент урока */}
                    <div className="lesson-content">
                        {renderLessonContent()}
                    </div>
                </div>
            </div>
        </Layout>
    );
};

export default LessonPage;