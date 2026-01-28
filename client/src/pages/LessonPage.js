import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import './LessonPage.css';

const LessonPage = () => {
    const navigate = useNavigate();
    const { lessonId } = useParams();
    const [lesson, setLesson] = useState(null);
    const [loading, setLoading] = useState(true);
    const [relatedFiles, setRelatedFiles] = useState([]);
    const progressRecordedRef = useRef(false);
    const timeoutRef = useRef(null);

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

    useEffect(() => {
        const loadLesson = async (id) => {
            try {
                const token = localStorage.getItem('token');
                const response = await fetch(`/api/lessons/${id}`, {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    }
                });
                const data = await response.json();
                if (data.success) {
                    setLesson(data.lesson);  
                    setRelatedFiles(data.lesson.files || []);
                    document.title = `${data.lesson.name} | Академия Автократии`;
                    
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
                    document.title = `Академия Автократии`;
                }
            } catch (error) {
                console.error('Ошибка загрузки урока:', error);
                document.title = `Академия Автократии`;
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
            const response = await fetch(`/api/lessons/${id}/progress`, {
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
        navigate(`/course/${lesson.id_course}`);
    };

    const handleFileClick = (fileId) => {
        navigate(`/file/${fileId}`);
    };

    const renderLessonContent = () => {
        if (!lesson) return null;
        switch (lesson.type) {
            case 1: // Видео
                const videoUrl = lesson.link;
                return (
                    <div>
                        <div className="lesson-container">
                            <div style={{position:"relative"}}>
                                <iframe
                                    src={`https://player.vimeo.com/video/${videoUrl}?badge=0&autopause=0&player_id=0&app_id=58479`}
                                    allow="autoplay; fullscreen; picture-in-picture; clipboard-write; encrypted-media; web-share"
                                    referrerPolicy="strict-origin-when-cross-origin"
                                    title={`${lesson.name}`}
                                    allowFullScreen
                                    className="lesson-video"
                                ></iframe>
                            </div>
                        </div>
                        {/* Блок с файлами под видео */}
                        {relatedFiles.length > 0 && (
                            <div className="lesson-files-section">
                                <div className="lesson-files-grid">
                                    {relatedFiles.map((file) => (
                                        <div key={file.id} className="lesson-file-item">
                                            <div className="lesson-file-header">
                                                {file.type === 1 &&
                                                (<p className="lesson-file-name">Презентация урока «{file.file_name}»</p>)
                                                }
                                                {file.type === 2 &&
                                                (<p className="lesson-file-name">Файл «{file.file_name}»</p>)
                                                } 
                                                {file.type === 3 &&
                                                (<p className="lesson-file-name">{file.file_name}</p>)
                                                }
                                            </div>
                                            <button 
                                                className="button button-primary"
                                                onClick={() => file.type === 3 ? window.open(file.file_link, '_blank') : handleFileClick(file.id)}
                                            >
                                                {file.type === 3 ?
                                                "Перейти"
                                                :
                                                "Открыть файл"
                                                }
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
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
            <div className="page">
                <div className="container">
                    <div className="loading">Загрузка урока...</div>
                </div>
            </div>
        );
    }

    if (!lesson) {
        return (
            <div className="page">
                <div className="container">
                    <div className="not-found">Урок не найден</div>
                </div>
            </div>
        );
    }

    return (
        <div className="page">
            <div className="container">
                <div className="header-page">
                    <div className="header-left">
                        <button className="button button-white" onClick={handleBack}>Назад</button>
                        <h1 className="h1">{lesson.name}</h1>
                    </div>
                </div>

                <div className="lesson-content">
                    {renderLessonContent()}
                </div>
            </div>
        </div>
    );
};

export default LessonPage;