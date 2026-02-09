import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import CustomTooltip from '../components/UI/CustomTooltip/CustomTooltip';
import './LessonPage.css';

const LessonPage = () => {
    const navigate = useNavigate();
    const { lessonId } = useParams();
    const [lesson, setLesson] = useState(null);
    const [loading, setLoading] = useState(true);
    const [relatedFiles, setRelatedFiles] = useState([]);
    const [isLessonCompleted, setIsLessonCompleted] = useState(false);
    const [canCompleteLesson, setCanCompleteLesson] = useState(false); // Новое состояние для доступности кнопки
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

    // Функция для записи прогресса урока
    const recordLessonProgress = async (id, type) => {
        // Если урок уже завершен, не отправляем прогресс
        if (isLessonCompleted) {
            // console.log('✅ Урок уже завершен, пропускаем запись прогресса');
            return;
        }
        
        try {
            const token = localStorage.getItem('token');
            const requestBody = {
                type: type
            };
            
            const response = await fetch(`/api/lessons/${id}/progress`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(requestBody)
            });

            const data = await response.json();
            if (data.success) {
                // console.log('✅ Прогресс урока записан:', data.progress);
                progressRecordedRef.current = true;
            } else {
                console.error('❌ Ошибка записи прогресса:', data.message);
            }
        } catch (error) {
            console.error('❌ Ошибка записи прогресса:', error);
        }
    };

    // Функция проверки и отправки 85% прогресса
    const checkAndSend85PercentProgress = useCallback(async (percent, currentTime, duration) => {
        // Если урок уже завершен, не проверяем прогресс
        if (isLessonCompleted) {
            // console.log('✅ Урок уже завершен, пропускаем проверку 85%');
            return false;
        }
        
        if (hasSent85PercentRef.current) {
            // console.log('⏭️ 85% уже отправлен, пропускаем');
            return false;
        }
        
        try {
            // console.log(`📊 Проверка 85%: ${percent.toFixed(2)}% (${currentTime.toFixed(1)}сек / ${duration.toFixed(1)}сек)`);    
            
            // Проверяем, что прошло минимум 30% времени от продолжительности видео с момента включения
            const requiredWatchedTime = duration * 0.3; // 30% от длительности видео
            
            // console.log(`⏱️ Проверка времени просмотра:`, {
            //     totalWatchedTime: totalWatchedTimeRef.current.toFixed(1),
            //     requiredWatchedTime: requiredWatchedTime.toFixed(1),
            //     percentage: ((totalWatchedTimeRef.current / duration) * 100).toFixed(1) + '%'
            // });
            
            // Если пользователь просмотрел менее 30% видео, не отправляем прогресс
            if (totalWatchedTimeRef.current < requiredWatchedTime) {
                // console.log(`⏸️ Пользователь просмотрел только ${totalWatchedTimeRef.current.toFixed(1)} сек из ${requiredWatchedTime.toFixed(1)} сек (${(totalWatchedTimeRef.current/duration*100).toFixed(1)}%), прогресс не засчитывается`);
                return false;
            }
            
            if (percent >= 85) {
                // console.log(`🎯 Обнаружено ${percent.toFixed(1)}% > 85%, кнопка разблокирована`);
                hasSent85PercentRef.current = true;
                // Разблокируем кнопку "Завершить"
                setCanCompleteLesson(true);
                return true;
            }
        } catch (error) {
            console.error('❌ Ошибка при проверке 85% прогресса:', error);
        }
        
        return false;
    }, [lessonId, isLessonCompleted]);

    // Функция обновления времени просмотра
    const updateWatchedTime = useCallback(() => {
        // Если урок уже завершен, не отслеживаем время
        if (isLessonCompleted) {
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
            // console.log('⏳ Создание плеера уже в процессе...');
            return;
        }
        
        const currentLesson = lessonRef.current;
        if (!currentLesson || currentLesson.type !== 1) {
            return;
        }

        if (playerInitializedRef.current) {
            // console.log('ℹ️ Плеер уже инициализирован');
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

        // console.log('🎬 Создаем Kinescope плеер...');
        
        playerFactory.create(containerId, {
            url: `https://kinescope.io/embed/${currentLesson.link}`,
            size: { width: '100%', height: '100%' },
            behavior: {
                autoPlay: false,
                muted: false
            }
        })
        .then((player) => {
            // console.log('✅ Kinescope плеер успешно создан');
            
            // Уничтожаем предыдущий плеер
            if (playerRef.current && playerRef.current.destroy) {
                try {
                    playerRef.current.destroy();
                    // console.log('♻️ Предыдущий плеер уничтожен');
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
                } else {
                    // console.log('✅ Урок уже завершен, обработчики событий не настраиваются');
                }
                playerEventHandlersSetRef.current = true;
            }
        })
        .catch((error) => {
            console.error('❌ Ошибка создания плеера:', error);
            playerCreationInProgressRef.current = false;
        });
    }, [lessonId, isLessonCompleted]);

    // Инициализация плеера Kinescope
    const initializeKinescopePlayer = useCallback(() => {
        const currentLesson = lessonRef.current;
        if (!currentLesson || currentLesson.type !== 1) {
            return;
        }

        if (playerInitializedRef.current) {
            // console.log('ℹ️ Плеер уже инициализирован');
            return;
        }

        // Если урок уже завершен, просто создаем плеер без обработчиков
        if (isLessonCompleted) {
            // console.log('✅ Урок уже завершен, создаем плеер без обработчиков прогресса');
        }

        const tryToCreatePlayer = () => {
            if (window.KinescopeIframePlayerFactory) {
                // console.log('✅ Найден KinescopeIframePlayerFactory, создаем плеер...');
                createKinescopePlayer(window.KinescopeIframePlayerFactory);
                return true;
            }
            return false;
        };

        if (kinescopeApiReadyRef.current) {
            // console.log('ℹ️ Kinescope API уже был готов, пробуем создать плеер...');
            const success = tryToCreatePlayer();
            if (success) return;
        }

        const scriptId = 'kinescope-player-api-script';
        if (!document.getElementById(scriptId)) {
            // console.log('📥 Загружаем Kinescope API скрипт...');
            
            window.onKinescopeIframeAPIReady = (playerFactory) => {
                // console.log('✅ Kinescope API готов (через onKinescopeIframeAPIReady)');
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
                // console.log('✅ Kinescope API скрипт загружен');
                kinescopeApiReadyRef.current = true;
                
                setTimeout(() => {
                    if (!playerInitializedRef.current) {
                        // console.log('🔄 Пробуем найти API после загрузки скрипта...');
                        tryToCreatePlayer();
                    }
                }, 500);
            };
            script.onerror = () => {
                console.error('❌ Ошибка загрузки Kinescope API скрипта');
            };
            document.head.appendChild(script);
        } else {
            // console.log('ℹ️ Kinescope API скрипт уже загружен, пробуем создать плеер...');
            kinescopeApiReadyRef.current = true;
            
            const checkApiInterval = setInterval(() => {
                if (tryToCreatePlayer()) {
                    clearInterval(checkApiInterval);
                }
            }, 200);
            
            setTimeout(() => {
                clearInterval(checkApiInterval);
                if (!playerInitializedRef.current) {
                    // console.log('⚠️ Не удалось создать плеер после всех попыток');
                }
            }, 5000);
        }
    }, [lessonId, createKinescopePlayer, isLessonCompleted]);

    // Настройка обработчиков событий плеера
    const setupPlayerEventHandlers = (player) => {
        // Если урок уже завершен, не настраиваем обработчики
        if (isLessonCompleted) {
            // console.log('✅ Урок уже завершен, обработчики событий не настраиваются');
            return;
        }
        
        // console.log('🎛️ Настраиваем обработчики событий плеера...');
        
        // Удаляем старые обработчики
        if (player.eventHandlers) {
            Object.values(player.eventHandlers).forEach(handler => {
                player.off(handler.event, handler.callback);
            });
        }
        
        player.eventHandlers = {};
        
        player.on(player.Events.Play, () => {
            // console.log('▶️ Воспроизведение началось');
            
            // Если урок уже завершен, не отслеживаем время
            if (isLessonCompleted) {
                // console.log('✅ Урок уже завершен, время просмотра не отслеживается');
                return;
            }
            
            // Засекаем время начала воспроизведения
            if (!videoStartTimeRef.current) {
                videoStartTimeRef.current = Date.now();
                // console.log(`⏱️ Начало отсчета времени просмотра`);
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
                
                // console.log(`⏸️ Пауза на ${currentTime.toFixed(1)} сек (${percent.toFixed(1)}%)`);
                // console.log(`⏱️ Общее просмотренное время: ${totalWatchedTimeRef.current.toFixed(1)} сек`);
                
                // Проверяем 85% при паузе
                if (percent >= 85 && !hasSent85PercentRef.current) {
                    // console.log(`⚠️ При паузе обнаружено ${percent.toFixed(1)}%`);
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
                
                const currentTime = await player.getCurrentTime();
                // console.log(`⏩ Перемотка на ${currentTime.toFixed(1)} сек`);
            } catch (error) {
                console.error('❌ Ошибка при обработке перемотки:', error);
            }
        });

        player.on(player.Events.Ready, () => {
            console.log('✅ Плеер полностью готов к воспроизведению');
        });

        // Обработчик возобновления после буферизации
        player.on(player.Events.Playing, () => {
            // console.log('▶️ Возобновление воспроизведения');
            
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

        // console.log('✅ Обработчики событий настроены');
    };

    // Функция для завершения урока
    const handleCompleteLesson = async () => {
        if (!canCompleteLesson || isLessonCompleted) return;
        
        try {;
            // Отправляем финальный прогресс (100%)
            await recordLessonProgress(lessonId, 1);
            
            // Обновляем состояние урока как завершенного
            setIsLessonCompleted(true);
            setCanCompleteLesson(false);
            
        } catch (error) {
            console.error('❌ Ошибка при завершении урока:', error);
        }
    };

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
                // console.log(`📥 Загрузка урока ${id}...`);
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
                    // console.log('✅ Урок загружен:', data.lesson.name);
                    
                    // Проверяем статус завершения урока
                    const lessonCompleted = data.lesson.is_lesson_completed || false;
                    setIsLessonCompleted(lessonCompleted);
                    
                    setLesson(data.lesson);
                    lessonRef.current = data.lesson;
                    setRelatedFiles(data.lesson.files || []);
                    document.title = `${data.lesson.name} | Академия Автократии`;
                    
                    // Сбрасываем флаги прогресса и таймеры
                    progressRecordedRef.current = false;
                    playerInitializedRef.current = false;
                    hasSent85PercentRef.current = false;
                    videoStartTimeRef.current = null;
                    totalWatchedTimeRef.current = 0;
                    isPlayingRef.current = false;
                    lastPlayTimeRef.current = null;
                    
                    if (lessonCompleted) {
                        console.log('✅ Урок уже завершен, все проверки прогресса отключены');
                    } else {
                        console.log('🔄 Урок не завершен, включаем отслеживание прогресса');
                    }
                } else {
                    console.error('❌ Ошибка загрузки урока:', data.message);
                    document.title = `Академия Автократии`;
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
            // console.log('🧹 Очистка ресурсов урока...');
            
            // Останавливаем все интервалы
            if (playerRef.current && playerRef.current.watchTimeInterval) {
                clearInterval(playerRef.current.watchTimeInterval);
            }
            
            if (playerRef.current && playerRef.current.destroy) {
                try {
                    playerRef.current.destroy();
                    // console.log('✅ Плеер уничтожен');
                } catch (e) {
                    console.warn('⚠️ Ошибка при уничтожении плеера:', e);
                }
                playerRef.current = null;
            }
            
            // Сбрасываем все флаги
            playerInitializedRef.current = false;
            hasSent85PercentRef.current = false;
            isPlayingRef.current = false;
            lastPlayTimeRef.current = null;
        };
    }, [lessonId]);

    // Инициализация плеера после загрузки урока
    useEffect(() => {
        if (lesson && lesson.type === 1) {
            // console.log('🎬 Видео урок обнаружен, готовим плеер...');
            const timer = setTimeout(() => {
                if (!playerInitializedRef.current) {
                    initializeKinescopePlayer();
                }
            }, 500);
            
            return () => clearTimeout(timer);
        }
    }, [lesson, initializeKinescopePlayer]);

    const handleBack = () => {
        navigate(`/course/${lesson?.id_course}`);
    };

    const handleFileClick = (fileId) => {
        navigate(`/file/${fileId}`);
    };

    const getGoogleDocsEmbedUrl = (url) => {
        if (!url) return '';
        if (url.includes('/embed')) {
            return url;
        }
        try {
            const urlObj = new URL(url);
            const pathParts = urlObj.pathname.split('/');
            if (url.includes('docs.google.com')) {
                if (url.includes('/document/')) {
                    const docId = pathParts[3];
                    return `https://docs.google.com/document/d/${docId}/preview`;
                } else if (url.includes('/presentation/')) {
                    const presId = pathParts[3];
                    return `https://docs.google.com/presentation/d/${presId}/embed`;
                } else if (url.includes('/spreadsheets/')) {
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

    const renderLessonContent = () => {
        if (!lesson) return null;
        
        switch (lesson.type) {
            case 1: // Видео
                const containerId = `kinescope-player-${lessonId}`;
                
                return (
                    <div>
                        <div className="lesson-container">
                            <div style={{position: "relative", paddingTop: "56.25%", width: "100%"}}>
                                <iframe 
                                    // src={`https://kinescope.io/embed/${lesson.link}`}
                                    allow="autoplay; fullscreen; picture-in-picture; encrypted-media; gyroscope; accelerometer; clipboard-write; screen-wake-lock;"
                                    allowFullScreen
                                    style={{
                                        position: "absolute", 
                                        width: "100%", 
                                        height: "100%", 
                                        top: "0", 
                                        left: "0",
                                        borderWidth: "0px"
                                    }}
                                    title={`Видео: ${lesson.name}`}
                                    id={containerId}
                                />
                            </div>
                        </div>
                        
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
                        />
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
                    <div className="header-right">
                        {
                            (lesson.type === 1 && !isLessonCompleted ?
                                (<CustomTooltip 
                                    text={!canCompleteLesson ? "Пожалуйста, досмотрите урок 😉" : ""}
                                    position="top"
                                    width="180px"
                                    delay={200}
                                >
                                    <button
                                        className="button button-primary"
                                        onClick={handleCompleteLesson}
                                        disabled={!canCompleteLesson || isLessonCompleted}
                                        style={{ position: 'relative' }}>
                                        Завершить
                                    </button>
                                </CustomTooltip>) :
                                (<div className='badge'>Урок пройден</div>)
                            )
                        }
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