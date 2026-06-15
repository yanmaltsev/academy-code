import React, { useEffect, useState } from 'react';
import './NoSubscriptionCourseModal.css';
import Icon from '../../../../UI/Icon/Icon';

const NoSubscriptionCourseModal = ({ isOpen, onClose, onConfirm, type = 'lesson', courseData = null }) => {
    const [courseInfo, setCourseInfo] = useState(null);
    const [isLprOrExpert, setIsLprOrExpert] = useState(false);

    useEffect(() => {
        if (isOpen && courseData) {
            setCourseInfo(courseData);
        }
    }, [isOpen, courseData]);

    useEffect(() => {
        const checkUserRole = () => {
            try {
                const userData = localStorage.getItem('user');
                if (userData) {
                    const user = JSON.parse(userData);
                    const hasLprOrExpert = user?.positions?.some(position => 
                        position?.name === 'lpr' || position?.name === 'expert'
                    );
                    setIsLprOrExpert(hasLprOrExpert || false);
                }
            } catch (error) {
                console.error('Ошибка проверки роли пользователя:', error);
                setIsLprOrExpert(false);
            }
        };
        
        if (isOpen) {
            checkUserRole();
        }
    }, [isOpen]);

    if (!isOpen) return null;

    // Функция для получения склонения "урок/урока/уроков"
    const getLessonsWord = (count) => {
        if (!count) return 'уроков';
        if (count % 10 === 1 && count % 100 !== 11) return 'урок';
        if (count % 10 >= 2 && count % 10 <= 4 && (count % 100 < 10 || count % 100 >= 20)) return 'урока';
        return 'уроков';
    };

    // Функция для получения склонения "курс/курса/курсов"
    const getCoursesWord = (count) => {
        if (!count) return 'курсов';
        if (count % 10 === 1 && count % 100 !== 11) return 'курс';
        if (count % 10 >= 2 && count % 10 <= 4 && (count % 100 < 10 || count % 100 >= 20)) return 'курса';
        return 'курсов';
    };

    const getTestsWord = (count) => {
        if (!count) return 'тестов';
        if (count % 10 === 1 && count % 100 !== 11) return 'тест';
        if (count % 10 >= 2 && count % 10 <= 4 && (count % 100 < 10 || count % 100 >= 20)) return 'теста';
        return 'тестов';
    };

    const completedFirstLesson = courseInfo?.completedFirstLesson || false; // пройден ли первый урок
    const totalLessonsInCourse = courseInfo?.lessonsCount || 0; // всего уроков (видео)
    const courseName = courseInfo?.courseName || 'Курс'; // название курса
    const hasFinalTest = courseInfo?.hasFinalTest !== false;
    const totalTestsInCourse = courseInfo?.testsCount - (hasFinalTest ? 1 : 0) || 0; // всего тестов (видео)
    const modules = courseInfo?.modules || [];

    const remainingLessons = totalLessonsInCourse - (completedFirstLesson ? 1 : 0);
  
    // Первые 3 урока из первого модуля
    const firstModule = modules.length > 0 ? modules[0] : null;
    const nextLessons = completedFirstLesson ? firstModule?.lessons?.slice(1, 4) : firstModule?.lessons?.slice(0, 3) || [];

    const remainingAfterFour = () => {
        let count = totalLessonsInCourse + totalTestsInCourse - nextLessons.length - (completedFirstLesson ? 1 : 0);
        return count;
    };

    // Статистика полного доступа
    const totalCourses = courseInfo?.totalCourses;
    const totalLessonsAllCourses = courseInfo?.totalLessonsAllCourses;
    const price = 5000;

    return (
        <div className="modal-overlay" onMouseDown={onClose}>
            <div className="modal-content modal-large" onMouseDown={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h2 className="modal-title">Продолжить обучение</h2>
                    <button className="close-button" onClick={onClose}>
                        <Icon width="30px" height="30px" url='/images/icons/close.svg'/>
                    </button>
                </div>

                <div className="modal-body">
                    {/* Прогресс */}
                    <div className="no-subscription-modal-progress">
                        {completedFirstLesson && 'Урок 1 пройден. '}
                        Впереди еще {remainingLessons} {getLessonsWord(remainingLessons)}
                        {totalTestsInCourse > 0 && `, ${totalTestsInCourse} ${getTestsWord(totalTestsInCourse)}`}
                        {` курса «${courseName}»`}
                        {hasFinalTest && ' и итоговый тест'}.
                    </div>

                    {/* Следующие уроки - показываем только если есть модули */}
                    {modules.length > 0 && firstModule && nextLessons.length > 0 && (
                        <div className="course-content-menu">
                            {/* Модули */}
                            {modules.length > 1 &&
                                <div className="type-toggle">
                                    {modules.map((module, idx) => (
                                        module.lessons && module.lessons.length > 0 && (
                                            <span key={module.id} className={`toggle-option ${idx === 0 ? 'active' : ''}`} style={{textAlign:"center"}}>
                                                {module.name}
                                            </span>
                                        )
                                    ))}
                                </div>
                            }

                            {/* Список уроков */}
                            <div className="course-lessons-list">
                                {nextLessons.map((lesson, idx) => (
                                <div key={lesson.id} className="course-lesson-item">
                                    <div className="course-lesson-left" style={{display: "flex"}}>
                                        <Icon 
                                            url={
                                                lesson.type === 1 
                                                    ? '/images/icons/lesson_video.svg'
                                                    : '/images/icons/lesson_test.svg'
                                            } 
                                            width="32" 
                                            height="32"
                                        />
                                        <div className="course-lesson-info">
                                            <span style={{fontWeight:"normal"}}>
                                                {idx + (completedFirstLesson ? 2 : 1)}.
                                                {lesson.type === 1 ? ' Урок ' : ' Тест '}
                                                «{lesson.name}»
                                            </span>
                                        </div>
                                    </div>
                                </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Остальные уроки */}
                    {remainingAfterFour() > 0 && (
                        <div className="no-subscription-modal-more-lessons">
                        ...и ещё {remainingAfterFour()} {getLessonsWord(remainingAfterFour())} и {getTestsWord(remainingAfterFour())} {hasFinalTest && ' + итоговый тест'}
                        </div>
                    )}

                    {/* Преимущества полного доступа */}
                    <div className="no-subscription-modal-full-access-benefits">
                        Полный доступ открывает:
                        {totalCourses && (<span> {totalCourses} {getCoursesWord(totalCourses)} · </span>)}
                        {totalLessonsAllCourses && (<span> {totalLessonsAllCourses} {getLessonsWord(totalLessonsAllCourses)} · </span>)}
                        <span> материалы Автократии ·</span>
                        <span> живые эфиры с экспертами ·</span>
                        <span> работу с командой ·</span>
                        <span> работу с документами</span>
                    </div>

                    <div className="no-subscription-modal-pricing-section">
                        {isLprOrExpert ? (
                            <>
                                <div className="price">{price.toLocaleString()} ₽/мес</div>
                                <button className="button button-normal button-primary-gradient" onClick={onConfirm}>
                                    Открыть полный доступ
                                </button>
                            </>)
                            : (
                                <span>Для получения доступа обратитесь к вашему руководителю</span>
                            )
                        }
                    </div>
                </div>
            </div>
        </div>
    );
};

export default NoSubscriptionCourseModal;