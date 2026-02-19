import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import './CoursePage.css';

const CoursePage = () => {
    const navigate = useNavigate();
    const { courseId } = useParams();
    const [course, setCourse] = useState(null);
    const [modules, setModules] = useState([]);
    const [lessonsByModule, setLessonsByModule] = useState({});
    const [materials, setMaterials] = useState([]);
    const [loading, setLoading] = useState(true);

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
        if (courseId) {
            loadCourseData(courseId);
        }
    }, [courseId]);

    // Загрузка прогресса пользователя
    const loadCourseData = async (id) => {
        try {
            const token = localStorage.getItem('token');
            // Загружаем курс с уроками
            const courseResponse = await fetch(`/api/courses/${id}/lessons`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });
            const courseData = await courseResponse.json();
            
            if (courseData.success) {
                setCourse(courseData.course);
                setModules(courseData.modules || []);
                
                document.title = `${courseData.course.name} | Академия Автократии`;
                
                // Загружаем прогресс пользователя по урокам
                const progressResponse = await fetch(`/api/user/progress`, {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    }
                });
                
                const progressData = await progressResponse.json();
                let processedLessonsByModule = {};
                
                // Если есть данные о прогрессе, отмечаем пройденные уроки
                if (progressData.success) {
                    const completedLessons = progressData.progress;
                    
                    // Обрабатываем уроки по модулям
                    Object.keys(courseData.lessonsByModule).forEach(moduleId => {
                        processedLessonsByModule[moduleId] = courseData.lessonsByModule[moduleId].map(lesson => {
                            // Находим прогресс для этого урока
                            const lessonProgress = completedLessons.find(progress => progress.id_lesson === lesson.id);
                            return {
                                ...lesson,
                                completed: lessonProgress ? true : false,
                                score: lessonProgress ? lessonProgress.score : 0
                            };
                        });
                    });
                } else {
                    processedLessonsByModule = courseData.lessonsByModule;
                }
                
                setLessonsByModule(processedLessonsByModule);
                setMaterials(courseData.materials || []);
            } else {
                console.error('Ошибка загрузки курса:', courseData.message);
                document.title = `Академия Автократии`;
            }
        } catch (error) {
            console.error('Ошибка загрузки курса:', error);
            document.title = `Академия Автократии`;
        } finally {
            setLoading(false);
        }
    };

    // Возвращаемся к курсам
    const handleBack = () => {
        navigate(`/courses`);
    };

    // Страница с отчетами
    const handleReport = (courseId, e) => {
        if (e) {
            e.stopPropagation();
        }
        navigate(`/course/${courseId}/report`);
    };

    // Открываем урок
    const handleLessonAction = (lesson) => {
        if (lesson.type === 3) {
            navigate(`/course/${courseId}/test/${lesson.id}`);
        } else {
            navigate(`/course/${courseId}/lesson/${lesson.id}`);
        }
    };

    // Открываем дополнительные материалы
    const handleAdditionalMaterials = (courseId) => {
        navigate(`/additional-materials/${courseId}`);
    };

    // Иконка урока
    const getLessonIcon = (type) => {
        switch (type) {
            case 1: // Видео
                return (
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <rect x="2" y="4" width="20" height="16" rx="2" stroke="currentColor" strokeWidth="2"/>
                        <path d="M10 8l6 4-6 4V8z" fill="currentColor"/>
                    </svg>
                );
            case 2: // Файл
                return (
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" stroke="currentColor" strokeWidth="2"/>
                        <polyline points="13 2 13 9 20 9" stroke="currentColor" strokeWidth="2"/>
                    </svg>
                );
            case 3: // Тест
                return (
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" stroke="currentColor" strokeWidth="2"/>
                        <polyline points="14 2 14 8 20 8" stroke="currentColor" strokeWidth="2"/>
                        <line x1="16" y1="13" x2="8" y2="13" stroke="currentColor" strokeWidth="2"/>
                        <line x1="16" y1="17" x2="8" y2="17" stroke="currentColor" strokeWidth="2"/>
                        <polyline points="10 9 9 9 8 9" stroke="currentColor" strokeWidth="2"/>
                    </svg>
                );
            default:
                return null;
        }
    };

    // Открыть тест или урок
    const getActionButton = (lesson) => {
        if (lesson.type === 3) {
            return (
                <button className="button button-primary">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" stroke="currentColor" strokeWidth="2"/>
                    <polyline points="14 2 14 8 20 8" stroke="currentColor" strokeWidth="2"/>
                    <line x1="16" y1="13" x2="8" y2="13" stroke="currentColor" strokeWidth="2"/>
                    <line x1="16" y1="17" x2="8" y2="17" stroke="currentColor" strokeWidth="2"/>
                    <polyline points="10 9 9 9 8 9" stroke="currentColor" strokeWidth="2"/>
                </svg>
                Пройти тест
                </button>
            );
        } else {
            return (
                <button className="open-button">
                <svg width="18" height="24" viewBox="0 0 15 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <polygon points="4,5 4,19 15,12" fill="none" strokeLinejoin="round"/>
                </svg>
                Открыть
                </button>
            );
        }
    };

    // Функция для получения дополнительной информации об уроке
    const getLessonAdditionalInfo = (lesson) => {
        const parts = [];
        // Для видео - продолжительность
        if (lesson.type === 1 && lesson.duration) {
            parts.push(formatDuration(lesson.duration));
        }
        // Для теста - количество вопросов
        if (lesson.type === 3 && lesson.questions_count > 0) {
            const questionText = getQuestionText(lesson.questions_count);
            parts.push(`${lesson.questions_count} ${questionText}`);
        }
        // Баллы
        if (lesson.scores > 0) {
            const scoreText = getScoreText(lesson.scores);
            const scoreElement = lesson.type === 3 ? (lesson.completed ? (
            <span key="scores"><strong style={{color: lesson.score*100/lesson.scores >= 70 ? '#039866' : 'red'}}>{lesson.score}</strong>/{lesson.scores} {scoreText}</span>
            ) : (
            <span key="scores">{lesson.scores} {scoreText}</span>
            )) :
            (lesson.completed ? (
            <strong key="scores" style={{color: '#039866'}}>{lesson.score} {scoreText}</strong>
            ) : (
            <span key="scores">{lesson.scores} {scoreText}</span>
            ));
            parts.push(scoreElement);
        }
    
        return parts.reduce((acc, part, index) => {
            if (index === 0) return [part];
            return [...acc, <span key={`separator-${index}`} className="lesson-separator"> · </span>, part];
        }, []);
    };

    // Функция для форматирования продолжительности видео из объекта interval
    const formatDuration = (duration) => {
        if (!duration) return '';
        try {
            const hours = duration.hours || 0;
            const minutes = duration.minutes || 0;
            const seconds = duration.seconds || 0;
            // Форматируем в HH:MM:SS
            if (hours > 0) {
                return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
            } else {
                return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
            }
        } catch (error) {
            console.error('Ошибка форматирования продолжительности:', error);
            console.log('Duration object:', duration);
            return '';
        }
    };

    // Функция для правильного склонения слова "вопрос"
    const getQuestionText = (count) => {
        if (count % 10 === 1 && count % 100 !== 11) {
            return 'вопрос';
        } else if ([2, 3, 4].includes(count % 10) && ![12, 13, 14].includes(count % 100)) {
            return 'вопроса';
        } else {
            return 'вопросов';
        }
    };

    const getScoreText = (count) => {
        if (count % 10 === 1 && count % 100 !== 11) {
            return 'балл';
        } else if ([2, 3, 4].includes(count % 10) && ![12, 13, 14].includes(count % 100)) {
            return 'балла';
        } else {
            return 'баллов';
        }
    };

    const calculateTotalScores = () => {
        let total = 0;
        Object.values(lessonsByModule).forEach(lessons => {
            lessons.forEach(lesson => {
                total += (lesson.scores || 0);
            });
        });
        return total;
    };

    const calculateEarnedScores = () => {
        let earned = 0;
        Object.values(lessonsByModule).forEach(lessons => {
            lessons.forEach(lesson => {
                if (lesson.completed) {
                    earned += (lesson.score || 0);
                }
            });
        });
        return earned;
    };

    // Получить название модуля по ID
    const getModuleName = (moduleId, index) => {
        const module = modules.find(m => m.id == moduleId);
        return module ? `Модуль ${index}. ${module.name || ''}` : ``;
    };

    // Получить описание модуля по ID
    const getModuleDescription = (moduleId) => {
        const module = modules.find(m => m.id == moduleId);
        return module ? module.description : null;
    };

    if (loading) {
        return (
            <div className="page">
                <div className="container">
                    <div className="loading">Загрузка курса...</div>
                </div>
            </div>
        );
    }

    if (!course) {
        return (
            <div className="page">
                <div className="container">
                    <div className="not-found">Курс не найден</div>
                </div>
            </div>
        );
    }

    const sortedModuleIds = Object.keys(lessonsByModule).sort((a, b) => {
        if (a === "0") return -1;
        if (b === "0") return 1;
        return parseInt(a) - parseInt(b);
    });

    return (
        <div className="page">
            <div className="container">
                <div className="header-page header-course">
                    <div className="header-left">
                        <button className="button button-white" onClick={handleBack}>
                            Назад
                        </button>
                        <h1 className="h1">{course.name}</h1>
                    </div>
                    <div className="header-right">
                        <button className="button button-primary" onClick={() => handleReport(courseId)}>
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <line x1="4" y1="20" x2="20" y2="20" stroke="currentColor" strokeWidth="1.5"></line>
                                <line x1="4" y1="20" x2="4" y2="4" stroke="currentColor" strokeWidth="1.5"></line>
                                <path d="M4 16 L8 12 L12 18 L16 10 L20 14" stroke="currentColor" strokeWidth="1.5" fill="none"></path>
                            </svg>
                            Отчет по курсу
                        </button>
                    </div>
                </div>

                <div className="content-card">
                    <div className="content-section">
                        <h2 className="h2">Содержание</h2>
                        <div className="course-stats">
                            <span className="lessons-count">
                                Всего уроков: {Object.values(lessonsByModule).reduce((total, lessons) => total + lessons.length, 0)}
                            </span>
                            <span className="stats-separator"> · </span>
                            <span className="total-scores">
                                Баллы {calculateEarnedScores()}/{calculateTotalScores()}
                            </span>
                            <span className="stats-separator"> · </span>
                            <span className="total-scores">
                                Процент прохождения: {calculateTotalScores() > 0 ? Math.round(calculateEarnedScores()*100/calculateTotalScores()) : 0}%
                            </span>
                        </div>
                        <div className='course-description'>
                            <span>{course.description || "Описание отсутствует"}</span>
                        </div>
                    </div>

                    <div className="lessons-list">
                        {sortedModuleIds.map((moduleId, moduleIndex) => (
                            <div key={moduleId} className="module-section">
                                {/* Заголовок модуля */}
                                <div className="module-info">
                                    {getModuleName(moduleId, moduleIndex+1)}
                                    {getModuleDescription(moduleId) && (
                                        getModuleDescription(moduleId)
                                    )}
                                </div>
                                
                                {/* Уроки модуля с правильной нумерацией (тесты без номера, но счетчик продолжается) */}
                                {(() => {
                                    let lessonCounter = 1;
                                    return lessonsByModule[moduleId].map((lesson) => {
                                        const isLesson = lesson.type === 1 || lesson.type === 2; // видео или файл
                                        const currentNumber = isLesson ? lessonCounter : null;
                                        if (isLesson) {
                                            lessonCounter++;
                                        }
                                        
                                        return (
                                            <div key={lesson.id} className="card" onClick={() => handleLessonAction(lesson)}>
                                                <div className="lesson-left">
                                                    <div className="lesson-icon">
                                                        {getLessonIcon(lesson.type)}
                                                    </div>
                                                    <div className="lesson-info">
                                                        <h3 className="h3" style={{marginBottom:'4px'}}>
                                                            {currentNumber ? `${currentNumber}. ` : ''}{lesson.name}
                                                        </h3>
                                                        <div className="lesson-details">
                                                            <span className="lesson-type">
                                                                {lesson.type_name}
                                                            </span>
                                                            {getLessonAdditionalInfo(lesson) && (
                                                                <>
                                                                    <span className="lesson-separator"> · </span>
                                                                    <span className="lesson-additional">
                                                                        {getLessonAdditionalInfo(lesson)}
                                                                    </span>
                                                                </>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="lesson-right">
                                                    {getActionButton(lesson)}
                                                </div>
                                            </div>
                                        );
                                    });
                                })()}
                            </div>
                        ))}

                        {materials.length !== 0 && (
                            <div className='card' onClick={() => handleAdditionalMaterials(courseId)}>
                                <div className="lesson-left">
                                    <div className="lesson-icon">
                                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                            <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" stroke="currentColor" strokeWidth="2"/>
                                            <polyline points="13 2 13 9 20 9" stroke="currentColor" strokeWidth="2"/>
                                        </svg>
                                    </div>
                                    <div className="lesson-info">
                                        <h3 className="h3" style={{marginBottom:'0px'}}>
                                            Доп. материалы
                                        </h3>
                                    </div>
                                </div>
                                <div className="lesson-right">
                                    <button className="open-button">
                                        <svg width="18" height="24" viewBox="0 0 15 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                                            <polygon points="4,5 4,19 15,12" fill="none" strokeLinejoin="round"/>
                                        </svg>
                                        Открыть
                                    </button>
                                </div>
                            </div>
                        )}
                
                        {/* Сообщение если нет уроков */}
                        {Object.keys(lessonsByModule).length === 0 && (
                            <div className="no-lessons">
                                В этом курсе пока нет уроков
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CoursePage;