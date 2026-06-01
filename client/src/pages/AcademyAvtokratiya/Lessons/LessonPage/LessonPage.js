import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import './LessonPage.css';
import { API_BASE_URL } from '../../../../api/api';
import Icon from '../../../../components/UI/Icon/Icon';
import CourseContent from '../../../../components/CourseContent/CourseContent';
import LectureContent from '../../../../components/LectureContent/LectureContent';
import ContentMenuModal from '../../../../components/Modal/AcademyAvtokratiya/ContentMenuModal/ContentMenuModal';
import LectureMenuModal from '../../../../components/Modal/Avtokratiya/LectureMenuModal/LectureMenuModal';
import BackNavigation from '../../../../components/UI/BackNavigation/BackNavigation';
import ConfettiEffect from '../../../../components/UI/ConfettiEffect/ConfettiEffect';

const LessonPage = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { lessonId } = useParams();
    const [course, setCourse] = useState(null);
    const [lesson, setLesson] = useState(null);
    const [loading, setLoading] = useState(true);
    const [presentationFiles, setPresentationFiles] = useState([]);
    const [otherFiles, setOtherFiles] = useState([]);
    const [isLessonCompleted, setIsLessonCompleted] = useState(false);
    const [activeTab, setActiveTab] = useState('materials');
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [isMobile, setIsMobile] = useState(window.innerWidth <= 1024);
    const [showConfetti, setShowConfetti] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    
    // Новые состояния
    const [viewing, setViewing] = useState(false);
    const [completedAt, setCompletedAt] = useState(null);

    const progressRecordedRef = useRef(false);
    const playerRef = useRef(null);
    const playerInitializedRef = useRef(false);
    const currentProgressRef = useRef(0);
    const lessonRef = useRef(null);
    const hasSent85PercentRef = useRef(false);
    const kinescopeApiReadyRef = useRef(false);
    const playerCreationInProgressRef = useRef(false);
    const playerEventHandlersSetRef = useRef(false);
    const videoStartTimeRef = useRef(null);
    const totalWatchedTimeRef = useRef(0);
    const isPlayingRef = useRef(false);
    const lastPlayTimeRef = useRef(null);
    
    // Новые рефы
    const initialServerTimeRef = useRef(0);
    const videoDurationRef = useRef(0);

    const imageBaseUrl = 'https://academy-avtokratiya.storage.yandexcloud.net';
    const isAvtokratiyaPage = location.pathname.includes('/avtokratiya');
    const userData = localStorage.getItem('user');
    const token = localStorage.getItem('token');
    
    if (!userData || !token) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = "/";
    }
    if (token) {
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
        const handleResize = () => {
            setIsMobile(window.innerWidth <= 1024);
        };

        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    // Функция сохранения времени просмотра
    const saveWatchedTime = useCallback(async () => {
        if (isLessonCompleted || viewing) {
            return;
        }
        const additionalTime = totalWatchedTimeRef.current - initialServerTimeRef.current;
        if (additionalTime > 0) {
            try {
                const token = localStorage.getItem('token');
                const response = await fetch(`${API_BASE_URL}/lessons/${lessonId}/progress`, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        action: 'time',
                        time_view: additionalTime
                    })
                });
                const data = await response.json();
                if (data.success) {
                    initialServerTimeRef.current = totalWatchedTimeRef.current;
                }
            } catch (error) {
                console.error('Ошибка сохранения времени просмотра:', error);
            }
        }
    }, [lessonId]);

    // Функция проверки и отправки 85% прогресса
    const checkAndSend85PercentProgress = useCallback(async (percent, currentTime, duration) => {
        if (isLessonCompleted || viewing) return false;

        if (hasSent85PercentRef.current) return false;

        try {
            if (percent >= 85 && totalWatchedTimeRef.current >= duration * 0.3) {
                hasSent85PercentRef.current = true;

                // Отправляем запрос на установку viewing=true
                try {
                    const token = localStorage.getItem('token');
                    const response = await fetch(`${API_BASE_URL}/lessons/${lessonId}/progress`, {
                        method: 'POST',
                        headers: {
                            'Authorization': `Bearer ${token}`,
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({ action: 'viewing' })
                    });
                    const data = await response.json();
                    if (data.success) {
                        setViewing(true);
                    }
                } catch (error) {
                    console.error('Ошибка установки viewing:', error);
                }

                return true;
            }
        } catch (error) {
            console.error('Ошибка при проверке 85% прогресса:', error);
        }
        return false;
    }, [lessonId, isLessonCompleted, viewing]);

    // Функция обновления времени просмотра
    const updateWatchedTime = useCallback(() => {
        // Если урок уже завершен, не отслеживаем время
        if (isLessonCompleted || viewing) {
            return;
        }
        
        if (isPlayingRef.current && lastPlayTimeRef.current) {
            const currentTime = Date.now();
            const timeDelta = (currentTime - lastPlayTimeRef.current) / 1000;
            totalWatchedTimeRef.current += timeDelta;
            lastPlayTimeRef.current = currentTime;
        }
    }, [isLessonCompleted]);

    // Функция создания плеера Kinescope
    const createKinescopePlayer = useCallback((playerFactory) => {
        if (playerCreationInProgressRef.current) {
            return;
        }
        
        const currentLesson = lessonRef.current;
        if (!currentLesson || currentLesson.type !== 1) {
            return;
        }

        if (playerInitializedRef.current) {
            return;
        }
        
        playerCreationInProgressRef.current = true;
        
        const containerId = `kinescope-player-${lessonId}`;
        const container = document.getElementById(containerId);
        
        if (!container) {
            console.error('❌ Контейнер для плеера не найден');
            playerCreationInProgressRef.current = false;
            return;
        }

        playerFactory.create(containerId, {
            url: `https://kinescope.io/embed/${currentLesson.link}`,
            size: { width: '100%', height: '100%' },
            behavior: {
                autoPlay: false,
                muted: false
            }
        })
        .then((player) => {
            // Уничтожаем предыдущий плеер
            if (playerRef.current && playerRef.current.destroy) {
                try {
                    playerRef.current.destroy();
                } catch (e) {
                    console.warn('⚠️ Ошибка при уничтожении предыдущего плеера:', e);
                }
            }
            
            playerRef.current = player;
            playerInitializedRef.current = true;
            playerCreationInProgressRef.current = false;
            
            if (!playerEventHandlersSetRef.current) {
                // Если урок не завершен, настраиваем обработчики событий
                if (!isLessonCompleted) {
                    setupPlayerEventHandlers(player);
                }
                playerEventHandlersSetRef.current = true;
            }
        })
        .catch((error) => {
            console.error('❌ Ошибка создания плеера:', error);
            playerCreationInProgressRef.current = false;
        });
    }, [lessonId, isLessonCompleted]);

    // Настройка обработчиков событий плеера
    const setupPlayerEventHandlers = (player) => {
        // Если урок уже завершен, не настраиваем обработчики
        if (isLessonCompleted) {
            return;
        }
        
        // Удаляем старые обработчики
        if (player.eventHandlers) {
            Object.values(player.eventHandlers).forEach(handler => {
                player.off(handler.event, handler.callback);
            });
        }
        
        player.eventHandlers = {};
        
        player.on(player.Events.Play, () => {
            // Если урок уже завершен, не отслеживаем время
            if (isLessonCompleted || viewing) {
                return;
            }
            
            // Засекаем время начала воспроизведения
            if (!videoStartTimeRef.current) {
                videoStartTimeRef.current = Date.now();
            }
            
            // Запускаем отсчет времени просмотра
            isPlayingRef.current = true;
            lastPlayTimeRef.current = Date.now();
            
            // Запускаем интервал для обновления времени просмотра
            if (player.watchTimeInterval) {
                clearInterval(player.watchTimeInterval);
            }
            player.watchTimeInterval = setInterval(updateWatchedTime, 1000);
        });

        player.on(player.Events.Pause, async () => {
            try {
                // Если урок уже завершен, не обрабатываем паузу
                if (isLessonCompleted) {
                    return;
                }
                
                // Останавливаем отсчет времени просмотра
                if (isPlayingRef.current && lastPlayTimeRef.current) {
                    isPlayingRef.current = false;
                    updateWatchedTime(); // Обновляем время до паузы
                    
                    if (player.watchTimeInterval) {
                        clearInterval(player.watchTimeInterval);
                    }
                }
                
                const currentTime = await player.getCurrentTime();
                const duration = await player.getDuration();
                const percent = (currentTime / duration) * 100;
                
                // Проверяем 85% при паузе
                if (percent >= 85 && !hasSent85PercentRef.current) {
                    await checkAndSend85PercentProgress(percent, currentTime, duration);
                }
            } catch (error) {
                console.error('❌ Ошибка при обработке паузы:', error);
            }
        });

        let lastTimeUpdateCall = 0;
        const TIME_UPDATE_THROTTLE = 1000; // 1 секунда
        
        player.on(player.Events.TimeUpdate, async (event) => {
            // Если урок уже завершен, не обрабатываем обновление времени
            if (isLessonCompleted) {
                return;
            }
            
            const now = Date.now();
            if (now - lastTimeUpdateCall < TIME_UPDATE_THROTTLE) {
                return; // Пропускаем слишком частые обновления
            }
            lastTimeUpdateCall = now;
            
            try {
                const percent = event.data.percent;
                const currentTime = event.data.currentTime;
                
                currentProgressRef.current = percent;
                
                // Проверяем 85%
                if (percent >= 85 && !hasSent85PercentRef.current) {                    
                    // Пробуем получить duration разными способами
                    try {
                        const duration = await player.getDuration();
                        await checkAndSend85PercentProgress(percent, currentTime, duration);
                    } catch (durationError) {
                        console.error('❌ Ошибка получения длительности:', durationError);
                        try {
                            // Если не удалось получить duration через API, используем оценку
                            const estimatedDuration = currentTime / (percent / 100);
                            await checkAndSend85PercentProgress(percent, currentTime, estimatedDuration);
                        } catch (error) {
                            console.error('❌ Ошибка при оценке длительности:', error);
                        }
                    }
                }
                
            } catch (error) {
                console.error('❌ Ошибка при обработке обновления времени:', error);
            }
        });

        player.on(player.Events.Seeked, async () => {
            try {
                // Если урок уже завершен, не логируем перемотку
                if (isLessonCompleted) {
                    return;
                }
                
                await player.getCurrentTime();
            } catch (error) {
                console.error('❌ Ошибка при обработке перемотки:', error);
            }
        });

        player.on(player.Events.Ready, () => {
            console.log('✅ Плеер полностью готов к воспроизведению');
            player.getDuration().then(duration => {
                videoDurationRef.current = duration;
            }).catch(e => console.warn('Не удалось получить длительность', e));
        });

        // Обработчик возобновления после буферизации
        player.on(player.Events.Playing, () => {
            // Если урок уже завершен, не обновляем время
            if (isLessonCompleted) {
                return;
            }
            
            if (!isPlayingRef.current) {
                isPlayingRef.current = true;
                lastPlayTimeRef.current = Date.now();
            }
        });

        // Добавляем обработчик ошибок
        player.on(player.Events.Error, (error) => {
            console.error('❌ Ошибка плеера:', error);
            if (isPlayingRef.current && !isLessonCompleted) {
                isPlayingRef.current = false;
                updateWatchedTime();
            }
        });
    };

    // Инициализация плеера Kinescope
    const initializeKinescopePlayer = useCallback(() => {
        const currentLesson = lessonRef.current;
        if (!currentLesson || currentLesson.type !== 1) {
            return;
        }

        if (playerInitializedRef.current) {
            return;
        }

        // Если урок уже завершен, просто создаем плеер без обработчиков
        if (isLessonCompleted) {
        }

        const tryToCreatePlayer = () => {
            if (window.KinescopeIframePlayerFactory) {
                createKinescopePlayer(window.KinescopeIframePlayerFactory);
                return true;
            }
            return false;
        };

        if (kinescopeApiReadyRef.current) {
            const success = tryToCreatePlayer();
            if (success) return;
        }

        const scriptId = 'kinescope-player-api-script';
        if (!document.getElementById(scriptId)) {
            
            window.onKinescopeIframeAPIReady = (playerFactory) => {
                kinescopeApiReadyRef.current = true;
                window.KinescopeIframePlayerFactory = playerFactory;
                
                setTimeout(() => {
                    if (!playerInitializedRef.current) {
                        createKinescopePlayer(playerFactory);
                    }
                }, 100);
            };
            
            const script = document.createElement('script');
            script.id = scriptId;
            script.src = 'https://player.kinescope.io/latest/iframe.player.js';
            script.async = true;
            script.onload = () => {
                kinescopeApiReadyRef.current = true;
                
                setTimeout(() => {
                    if (!playerInitializedRef.current) {
                        tryToCreatePlayer();
                    }
                }, 500);
            };
            script.onerror = () => {
                console.error('❌ Ошибка загрузки Kinescope API скрипта');
            };
            document.head.appendChild(script);
        } else {
            kinescopeApiReadyRef.current = true;
            
            const checkApiInterval = setInterval(() => {
                if (tryToCreatePlayer()) {
                    clearInterval(checkApiInterval);
                }
            }, 200);
            
            setTimeout(() => {
                clearInterval(checkApiInterval);
                if (!playerInitializedRef.current) {
                }
            }, 5000);
        }
    }, [lessonId, createKinescopePlayer, isLessonCompleted]);

    // Эффект для сохранения времени при выходе со страницы
    useEffect(() => {
        const handleBeforeUnload = () => {
            if (isLessonCompleted || viewing) {
                return;
            }

            const additionalTime = totalWatchedTimeRef.current - initialServerTimeRef.current;
            if (additionalTime > 0) {
                const token = localStorage.getItem('token');
                fetch(`${API_BASE_URL}/lessons/${lessonId}/progress`, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ action: 'time', time_view: additionalTime }),
                    keepalive: true
                }).catch(e => console.error('Ошибка отправки времени при выгрузке', e));
            }
        };

        window.addEventListener('beforeunload', handleBeforeUnload);

        return () => {
            window.removeEventListener('beforeunload', handleBeforeUnload);
            saveWatchedTime(); // сохраняем при размонтировании (например, переходе по ссылке)
        };
    }, [saveWatchedTime, lessonId]);

    // Эффект для обновления времени просмотра
    useEffect(() => {
        // Если урок уже завершен, не запускаем интервал
        if (isLessonCompleted) {
            return;
        }
        
        const interval = setInterval(() => {
            if (isPlayingRef.current && lastPlayTimeRef.current) {
                updateWatchedTime();
            }
        }, 1000);

        return () => {
            clearInterval(interval);
        };
    }, [updateWatchedTime, isLessonCompleted]);

    useEffect(() => {
        const loadLesson = async (id) => {
            try {
                const token = localStorage.getItem('token');
                const response = await fetch(`${API_BASE_URL}/lessons/${id}`, {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    }
                });
                const data = await response.json();
                if (data.success) {
                    document.title = data.lesson.name;
                    if (data.lesson.id_category === 1)
                        loadCourseData(data.lesson.id_course);
                    
                    // Устанавливаем состояние прогресса
                    setViewing(data.lesson.viewing || false);
                    setCompletedAt(data.lesson.completed_at);
                    setIsLessonCompleted(!!data.lesson.completed_at);

                    // Инициализируем время
                    const serverTime = data.lesson.time_view || 0;
                    initialServerTimeRef.current = serverTime;
                    totalWatchedTimeRef.current = serverTime;

                    // Если урок уже просмотрен или viewing=true, не нужно отправлять 85% повторно
                    hasSent85PercentRef.current = data.lesson.viewing ? true : false;
                    
                    setLesson(data.lesson);
                    lessonRef.current = data.lesson;
                    const files = data.lesson.files || [];
                    const presentations = files.filter(file => file.type === 1);
                    const others = files.filter(file => file.type !== 1);

                    setPresentationFiles(presentations);
                    setOtherFiles(others);
                    if (others.length === 0) {
                        if (data.lesson.abstract && data.lesson.abstract.trim() !== '')
                            setActiveTab('abstract');
                        else
                            setActiveTab('author');
                    } else {
                        setActiveTab('materials');
                    }
                    
                    // Сбрасываем флаги прогресса и таймеры
                    progressRecordedRef.current = false;
                    playerInitializedRef.current = false;
                    videoStartTimeRef.current = null;
                    isPlayingRef.current = false;
                    lastPlayTimeRef.current = null;
                    
                    if (data.lesson.completed_at) {
                        console.log('✅ Урок уже завершен, все проверки прогресса отключены');
                    } else {
                        console.log('🔄 Урок не завершен, включаем отслеживание прогресса');
                    }
                } else {
                    console.error('❌ Ошибка загрузки урока:', data.message);
                    document.title = `Академия Автократии`;
                    setErrorMessage(data.message);
                }
            } catch (error) {
                console.error('❌ Ошибка загрузки урока:', error);
                document.title = `Академия Автократии`;
            } finally {
                setLoading(false);
            }
        };
        
        if (lessonId) {
            loadLesson(lessonId);
        }
        
        return () => {
            // Останавливаем все интервалы
            if (playerRef.current && playerRef.current.watchTimeInterval) {
                clearInterval(playerRef.current.watchTimeInterval);
            }
            
            if (playerRef.current && playerRef.current.destroy) {
                try {
                    playerRef.current.destroy();
                } catch (e) {
                    console.warn('⚠️ Ошибка при уничтожении плеера:', e);
                }
                playerRef.current = null;
            }
            
            // Сбрасываем все флаги
            playerInitializedRef.current = false;
            isPlayingRef.current = false;
            lastPlayTimeRef.current = null;
        };
    }, [lessonId]);

    // Инициализация плеера после загрузки урока
    useEffect(() => {
        if (lesson && lesson.type === 1) {
            const timer = setTimeout(() => {
                if (!playerInitializedRef.current) {
                    initializeKinescopePlayer();
                }
            }, 500);
            
            return () => clearTimeout(timer);
        }
    }, [lesson, initializeKinescopePlayer]);

    // Загрузка информации о курсе
    const loadCourseData = async (id) => {
        try {
            const token = localStorage.getItem('token');
            const courseResponse = await fetch(`${API_BASE_URL}/courses/${id}`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });
            const courseData = await courseResponse.json();
            
            if (courseData.success) {
                setCourse(courseData.course);
            } else {
                console.error('Ошибка загрузки курса:', courseData.message);
            }
        } catch (error) {
            console.error('Ошибка загрузки курса:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleBack = () => {
        if (isAvtokratiyaPage)
            if (lesson?.id_category === 1)
                navigate(`/avtokratiya/course/${lesson?.id_course}`);
            else{
                navigate((location.pathname).substring(0, (location.pathname).lastIndexOf('/')));
            }
        else
            navigate(`/course/${lesson?.id_course}`);
    };

    const handleOpenMenu = (e) => {
        e.stopPropagation();
        setIsMenuOpen(true);
    };

    const handleCloseMenu = () => {
        setIsMenuOpen(false);
    };

    // Функция для завершения урока
    const handleCompleteLesson = async () => {
        if (!viewing || isLessonCompleted) return;

        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`${API_BASE_URL}/lessons/${lessonId}/progress`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ action: 'complete' })
            });
            const data = await response.json();
            if (data.success) {
                setIsLessonCompleted(true);
                setCompletedAt(data.progress.datetime);

                setShowConfetti(true);

                window.dispatchEvent(new CustomEvent('refreshCourseContent'));
            }
        } catch (error) {
            console.error('Ошибка при завершении урока:', error);
        }
    };

    const renderLessonContent = () => {
        if (!lesson) return null;
        
        const containerId = `kinescope-player-${lessonId}`;
                
        return (
            <div>
                <div className="lesson-container">
                    <div style={{position: "relative", paddingTop: "56.25%", width: "100%"}}>
                        <iframe 
                            allow="autoplay; fullscreen; picture-in-picture; encrypted-media; gyroscope; accelerometer; clipboard-write; screen-wake-lock;"
                            allowFullScreen
                            style={{
                                position: "absolute", 
                                width: "100%", 
                                height: "100%", 
                                top: "0", 
                                left: "0",
                                borderWidth: "0px",
                                borderRadius: "20px"
                            }}
                            title={`Видео: ${lesson.name}`}
                            id={containerId}
                        />
                    </div>
                </div>
            </div>
        );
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
                    <div className="not-found">{errorMessage || 'Урок не найден'}</div>
                </div>
            </div>
        );
    }

    return (
        <div className="page">
            <ConfettiEffect 
                active={showConfetti} 
                duration={3000}
                onComplete={() => setShowConfetti(false)}
            />
            <div className="container">
                <div className={(lesson.id_category === 1 || lesson.id_category === 5) ? 'content-lesson-course' : 'content-lesson-course not-course'}>
                    <div className='content-lesson'>
                        <div className='back-section' onClick={handleBack}>
                            <Icon url='/images/icons/arrow_back.svg' width={5} height={10} />
                            <span className="back-navigation__text">Назад</span>
                            <span>|</span>
                            <span className='extra_text'>{lesson?.id_category === 1 ? course?.name : lesson.name}</span>
                            <div style={{marginLeft: "auto"}}>
                                {isMobile && (lesson?.id_category === 1 || lesson?.id_category === 5) && (
                                    <div onClick={handleOpenMenu} style={{height: "40px"}}>
                                        <Icon className='burger' url='/images/icons/burger.svg' width={40} height={40}/>
                                    </div>
                                )}
                            </div>
                        </div>
                        {/* Видео */}
                        {renderLessonContent()}

                        {/* Завершить / Урок пройден */}
                        {!isLessonCompleted ? (
                            viewing && (
                                <button
                                    className="button button-normal button-primary-gradient"
                                    onClick={handleCompleteLesson}
                                >
                                    Завершить
                                </button>
                            )
                        ) : (
                            <div className='badge-completed'>Урок пройден</div>
                        )}

                        {/* Модуль и название */}
                        {lesson?.id_category === 1 &&
                            <div className='lesson-title'>
                                {lesson.module_description && (
                                    <span className='lesson-module'>
                                        Модуль {lesson.module_number}. {lesson.module_description}
                                    </span>
                                )}
                                <span className='lesson-name'>
                                    {lesson.module_description 
                                        ? `${lesson.lesson_in_module_number}. ${lesson.name}`
                                        : `${lesson.number}. ${lesson.name}`
                                    }
                                </span>
                            </div>
                        }    
                        

                        {/* Презентации к уроку */}
                        {presentationFiles.length > 0 && (
                            <div className="lesson-files">
                                {presentationFiles.map((file) => (
                                    <div key={file.id} className="lesson-file-item" onClick={() => window.open(file.file_link, '_blank')}>
                                        <div className='lesson-file-left'>
                                            <Icon 
                                                url='/images/icons/presentation.svg'
                                                width="40" 
                                                height="40"
                                            />
                                            <p className="lesson-file-name">
                                                {`Презентация «${file.file_name}»`}
                                            </p> 
                                        </div>
                                        <div className='lesson-file-right'>
                                            <Icon url='/images/icons/link.svg' width="20px" height="20px"/>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Заголовки табов */}
                        <div className="lesson-tabs">
                            {otherFiles.length > 0 && (
                                <button 
                                    className={`tab-btn ${activeTab === 'materials' ? 'active' : ''}`}
                                    onClick={() => setActiveTab('materials')}
                                >
                                    Материалы
                                </button>
                            )}
                            {lesson?.abstract &&
                                <button 
                                    className={`tab-btn ${activeTab === 'abstract' ? 'active' : ''}`}
                                    onClick={() => setActiveTab('abstract')}
                                >
                                    Описание
                                </button>
                            }
                            {lesson?.id_author &&
                                <button 
                                    className={`tab-btn ${activeTab === 'author' ? 'active' : ''}`}
                                    onClick={() => setActiveTab('author')}
                                >
                                    {(() => {
                                        if (lesson?.id_category === 3) return 'О госте';
                                        if (lesson?.id_category === 5) return 'О спикере';
                                        return 'Об авторе';
                                    })()}
                                </button>
                            }
                        </div>

                        {/* Контент табов */}
                        <div className="tab-content">
                            {otherFiles.length > 0 && activeTab === 'materials' && (
                                <div className="tab-pane">
                                    <span className='tab-title'>Доп. материалы к уроку</span>
                                    <div className="lesson-files">
                                        {otherFiles.map((file) => (
                                            <div key={file.id} className="lesson-file-item" onClick={() => window.open(file.file_link, '_blank')}>
                                                <div className='lesson-file-left'>
                                                    {(file.type === 2) && (
                                                        <Icon 
                                                            url='/images/icons/file.svg'
                                                            width="40" 
                                                            height="40"
                                                        />
                                                    )}
                                                    <span className="lesson-file-name">
                                                        {file.type === 2 ? `Файл «${file.file_name}»` : file.file_name}
                                                    </span> 
                                                </div>
                                                <div className='lesson-file-right'>
                                                    <Icon url='/images/icons/link.svg' width="20px" height="20px"/>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {lesson?.abstract && activeTab === 'abstract' && (
                                <div className="tab-pane">
                                    <span className='tab-title'>Описание</span>
                                    <div className='abstract-section' dangerouslySetInnerHTML={{ __html: lesson?.abstract }}></div>
                                </div>
                            )}

                            {lesson?.id_author && activeTab === 'author' && (
                                <div className="tab-pane">
                                    <span className='tab-title'>{(() => {
                                        if (lesson?.id_category === 3) return 'О госте';
                                        if (lesson?.id_category === 5) return 'О спикере';
                                        return 'Об авторе';
                                    })()}</span>
                                    <div className='author-section'>
                                        <img 
                                            src={`${imageBaseUrl}/users/${lesson?.id_author}.png`}
                                            alt={lesson?.author}
                                            className="author-image"
                                            onError={(e) => {
                                                e.target.onerror = null;
                                                e.target.src = `${imageBaseUrl}/users/profile_default.svg`;
                                            }}
                                        />
                                        <div className='author-info'>
                                            <span>{lesson?.author}</span>
                                            <span>{lesson?.author_description}</span>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                    <div className='content-course'>
                        <div className='content-course'>
                            {lesson?.id_category === 5 ? (
                                <LectureContent lessonId={lessonId} />
                            ) : (
                                <CourseContent courseId={course?.id} lessonId={lessonId}/>
                            )}
                        </div>
                    </div>
                </div>
            </div>
            {lesson?.id_category === 5 ? (
                <LectureMenuModal 
                    isOpen={isMenuOpen}
                    onClose={handleCloseMenu}
                    lectureId={lessonId}
                    lectureName={lesson?.name}
                />
            ) : (
                <ContentMenuModal 
                    isOpen={isMenuOpen}
                    onClose={handleCloseMenu}
                    courseId={course?.id}
                    lessonId={lessonId}
                    courseName={course?.name}
                />
            )}
        </div>
    );
};

export default LessonPage;