import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import './CourseContent.css';
import { API_BASE_URL } from '../../api/api';
import Icon from '../UI/Icon/Icon';
import NoSubscriptionCourseModal from '../Modal/AcademyAvtokratiya/NoSubscriptionModal/NoSubscriptionCourseModal/NoSubscriptionCourseModal';
import PaymentModal from '../Modal/AcademyAvtokratiya/PaymentModal/PaymentModal';

const CourseContent = ({ courseId: propCourseId, lessonId: propLessonId }) => {
    const location = useLocation();
    const { courseId: paramCourseId, lessonId: paramLessonId } = useParams();

    const courseId = propCourseId || paramCourseId;
    const lessonId = propLessonId || paramLessonId;
    
    const [lessonsByModule, setLessonsByModule] = useState({});
    const [materials, setMaterials] = useState([]);
    const [hasFullAccess, setHasFullAccess] = useState(true);
    
    // Состояние для активного модуля
    const [activeModule, setActiveModule] = useState(null);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [modalType, setModalType] = useState('lesson');
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);

    const [courseDetails, setCourseDetails] = useState(null);

    const isAvtokratiyaPage = location.pathname.includes('/avtokratiya');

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

    useEffect(() => {
        if (courseId) {
            loadCourseData(courseId);
        }
    }, [courseId]);

    useEffect(() => {
        const handleRefresh = () => {
            if (courseId) {
                loadCourseData(courseId);
            }
        };
        
        window.addEventListener('refreshCourseContent', handleRefresh);
        
        return () => {
            window.removeEventListener('refreshCourseContent', handleRefresh);
        };
    }, [courseId]);

    // Загрузка информации о курсе
    const loadCourseData = async (id) => {
        try {
            const token = localStorage.getItem('token');
            // Загружаем курс с уроками
            const courseResponse = await fetch(`${API_BASE_URL}/courses/${id}/lessons`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });
            const courseData = await courseResponse.json();
            
            if (courseData.success) {
                setHasFullAccess(courseData.has_full_access || false);
                
                // Загружаем прогресс пользователя по урокам
                const progressResponse = await fetch(`${API_BASE_URL}/user/progress`, {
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

                const statsResponse = await fetch(`${API_BASE_URL}/courses/courses-lessons-stats`, {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    }
                });
                
                const statsData = await statsResponse.json();

                setCourseDetails({
                    completedFirstLesson: getCompletedFirstLesson(processedLessonsByModule),
                    lessonsCount: getLessonsCount(processedLessonsByModule)[0],
                    testsCount: getLessonsCount(processedLessonsByModule)[1],
                    courseName: courseData.course?.name,
                    hasFinalTest: hasFinalTestInCourse(processedLessonsByModule),
                    modules: getModulesStructure(processedLessonsByModule),
                    totalCourses: statsData.success ? statsData.total_courses : 0,
                    totalLessonsAllCourses: statsData.success ? statsData.total_lessons : 0
                });
                
                // Получаем отсортированные ID модулей
                const sortedIds = Object.keys(processedLessonsByModule).sort((a, b) => {
                    if (a === "0") return -1;
                    if (b === "0") return 1;
                    return parseInt(a) - parseInt(b);
                });
                
                // Определяем модуль для отображения
                if (lessonId) {
                    // Если есть lessonId, ищем модуль с этим уроком
                    findModuleWithLesson(lessonId, processedLessonsByModule);
                } else {
                    // Если нет lessonId (страница доп. материалов), выбираем первый модуль
                    if (sortedIds.length > 0) {
                        setActiveModule(sortedIds[0]);
                    }
                }
            } else {
                console.error('Ошибка загрузки курса:', courseData.message);
            }
        } catch (error) {
            console.error('Ошибка загрузки курса:', error);
        }
    };

    // Подсчет пройденных уроков
    const getCompletedFirstLesson = (lessonsData) => {
        return Object.values(lessonsData)[0][0].completed;
    };

    // Подсчет общего количества уроков
    const getLessonsCount = (lessonsData) => {
        let countLesson = 0;
        let countTest = 0;
        Object.values(lessonsData).forEach(lessons => {
            lessons.forEach(lesson => {
                if (lesson.type === 1) {
                    countLesson++;
                }
                if (lesson.type === 3) {
                    countTest++;
                }
            });
        });
        return [countLesson, countTest];
    };

    // Проверка наличия итогового теста
    const hasFinalTestInCourse = (lessonsData) => {
        const lastModule = Object.values(lessonsData)[Object.values(lessonsData).length - 1];
        const lastLesson = [...lastModule].reverse()[0];
        const hasFinalTestInCourse = lastLesson?.name?.toLowerCase().includes('итоговый тест');
        return hasFinalTestInCourse || false;
    };

    // Получение структуры модулей для отображения следующих уроков
    const getModulesStructure = (lessonsData) => {
        const modules = [];
        const sortedModuleIds = Object.keys(lessonsData).sort((a, b) => {
            if (a === "0") return -1;
            if (b === "0") return 1;
            return parseInt(a) - parseInt(b);
        });

        sortedModuleIds.forEach(moduleId => {
            const moduleLessons = lessonsData[moduleId];
            if (moduleLessons.length > 0) {
                modules.push({
                    id: moduleId,
                    name: `Модуль ${moduleId}`,
                    lessons: moduleLessons.map(lesson => ({
                        id: lesson.id,
                        name: lesson.name,
                        type: lesson.type
                    }))
                });
            }
        });

        return modules;
    };

    // Функция для поиска модуля, содержащего текущий урок
    const findModuleWithLesson = (targetLessonId, lessonsData) => {
        for (const moduleId in lessonsData) {
            const hasLesson = lessonsData[moduleId].some(lesson => lesson.id == targetLessonId);
            if (hasLesson) {
                setActiveModule(moduleId);
                return;
            }
        }
        // Если не нашли, устанавливаем первый модуль
        const moduleIds = Object.keys(lessonsData).sort((a, b) => {
            if (a === "0") return -1;
            if (b === "0") return 1;
            return parseInt(a) - parseInt(b);
        });
        if (moduleIds.length > 0) {
            setActiveModule(moduleIds[0]);
        }
    };

    // Открываем дополнительные материалы
    const handleAdditionalMaterials = (courseId) => {
        if (!hasFullAccess) {
            showSubscriptionModal('material');
            return;
        }

        if (isAvtokratiyaPage)
            window.location.href = `/avtokratiya/additional-materials/${courseId}`;
        else    
            window.location.href = `/additional-materials/${courseId}`;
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
            const scoreElement = lesson.type === 3 ?
                (lesson.completed &&
                    (
                        <span key={`score-${lesson.id}`}>
                            {lesson.score}/{lesson.scores} баллов
                        </span>
                    )
                ) :
                (<span key={`score-${lesson.id}`}>{lesson.scores} {scoreText}</span>);
            
            if (scoreElement) {
                parts.push(scoreElement);
            }
        }

        // Собираем результат с сепараторами между элементами
        return parts.flatMap((part, index) => {
            if (index === parts.length - 1) return [part];
            return [part, <Icon key={`separator-${lesson.id}-${index}`} url='/images/icons/point.svg' width={3} height={3}/>];
        });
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

    const sortedModuleIds = Object.keys(lessonsByModule).sort((a, b) => {
        if (a === "0") return -1;
        if (b === "0") return 1;
        return parseInt(a) - parseInt(b);
    });

    // Открываем урок
    const handleLessonAction = (lesson) => {
        // Если урок заблокирован, показываем сообщение
        if (lesson.disabled) {
            showSubscriptionModal('lesson');
            return;
        }

        if (lesson.type === 3) {
            if (isAvtokratiyaPage)
                window.location.href = `/avtokratiya/course/${courseId}/test/${lesson.id}`;
            else   
                window.location.href = `/course/${courseId}/test/${lesson.id}`;
        } else {
            if (isAvtokratiyaPage)
                window.location.href = `/avtokratiya/course/${courseId}/lesson/${lesson.id}`;
            else
                window.location.href = `/course/${courseId}/lesson/${lesson.id}`;
        }
    };

    // Проверка, активен ли урок
    const isLessonActive = (lesson) => {
        return lesson.id == lessonId;
    };

    const isAdditionalMaterialsActive = () => {
        return !lessonId && materials.length > 0;
    };

    return (
        <>
            <div className="course-content-menu">
                {/* Переключатель модулей */}
                {sortedModuleIds.length > 1 && (
                    <div className="type-toggle">
                        {sortedModuleIds.map((moduleId, index) => {
                            const isActive = activeModule === moduleId;
                            const moduleLabel = sortedModuleIds.length > 2 ? `М${index + 1}` : `Модуль ${index + 1}`;

                            return (
                                <button
                                    key={moduleId}
                                    className={`toggle-option ${isActive ? 'active' : ''}`}
                                    onClick={() => setActiveModule(moduleId)}
                                >
                                    {moduleLabel}
                                </button>
                            );
                        })}
                    </div>
                )}

                <div className="course-lessons-list">
                    {/* Показываем только активный модуль */}
                    {activeModule && lessonsByModule[activeModule] && (
                        <div key={`module-${activeModule}`} className="course-module-section">
                            {(() => {
                                let lessonCounter = 1;
                                return lessonsByModule[activeModule].map((lesson) => {
                                    const isLesson = lesson.type === 1;
                                    const currentNumber = isLesson ? lessonCounter : null;
                                    if (isLesson) {
                                        lessonCounter++;
                                    }
                                    
                                    return (
                                        <div 
                                            key={lesson.id} 
                                            className={`course-lesson-item ${isLessonActive(lesson) ? 'active-lesson' : ''} ${lesson.disabled ? 'disabled-lesson' : ''}`} 
                                            onClick={() => handleLessonAction(lesson)}
                                        >
                                            <div className="course-lesson-left" style={{display: "flex"}}>
                                                <Icon 
                                                    url={
                                                        lesson.type === 1 
                                                            ? (lesson.id == lessonId ? '/images/icons/lesson_video_yellow.svg' : '/images/icons/lesson_video.svg')
                                                            : (lesson.id == lessonId ? '/images/icons/lesson_test_yellow.svg' : '/images/icons/lesson_test.svg')
                                                    } 
                                                    width="32" 
                                                    height="32"
                                                />
                                                <div className="course-lesson-info">
                                                    <span>
                                                        {currentNumber && `${currentNumber}. `}
                                                        {lesson.type === 3 ? 'Тест «' : ''}
                                                        {lesson.name}
                                                        {lesson.type === 3 ? '»' : ''}
                                                    </span>
                                                        <div className="course-lesson-details" style={{display: "flex"}}>
                                                        {getLessonAdditionalInfo(lesson) && (
                                                            <>
                                                                {getLessonAdditionalInfo(lesson)}
                                                            </>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="course-lesson-right">
                                                {lesson.completed && ((lesson.score * 100 / lesson.scores) > 70) &&
                                                    (<Icon url='/images/icons/check_mark.svg' width={36} height={36}/>)
                                                }
                                            </div>
                                        </div>
                                    );
                                });
                            })()}
                        </div>
                    )}

                    {materials.length !== 0 && (
                        <div 
                            key="additional-materials"
                            className={`additional-materials course-lesson-item ${isAdditionalMaterialsActive() ? 'active-material' : ''} ${!hasFullAccess ? 'disabled-lesson' : ''}`} 
                            onClick={() => handleAdditionalMaterials(courseId)}
                        >
                            <div className="course-lesson-left" style={{display: "flex"}}>
                                <Icon 
                                    url={isAdditionalMaterialsActive() ? '/images/icons/lesson_materials_yellow.svg' : '/images/icons/lesson_materials.svg'}
                                    width="32" 
                                    height="32"
                                />
                                <div className="course-lesson-info">
                                    <div className="course-lesson-info">
                                        <span>Доп. материалы к курсу</span>
                                        <div className="course-lesson-details" style={{display: "flex"}}>
                                            {materials.length} шт.
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
            <NoSubscriptionCourseModal 
                isOpen={isModalOpen}
                onClose={closeModal}
                onConfirm={handleSubscribe}
                type={modalType}
                courseData={courseDetails}
            />

            <PaymentModal 
                isOpen={isPaymentModalOpen}
                onClose={closePaymentModal}
            />
        </>
    );
};

export default CourseContent;