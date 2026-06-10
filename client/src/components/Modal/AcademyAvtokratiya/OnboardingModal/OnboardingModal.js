import React, { useState, useEffect, useRef, useCallback } from 'react';
import './OnboardingModal.css';
import Icon from '../../../UI/Icon/Icon';
import { API_BASE_URL } from '../../../../api/api';

const OnboardingModal = ({ isOpen, onClose, userId }) => {
    const [currentStep, setCurrentStep] = useState(1);
    const [formData, setFormData] = useState({
        // Личные данные
        name: '',
        surname: '',
        birthday: '',
        telegram: '',
        // Данные о бизнесе
        businessType: '',
        teamSize: '',
        companyName: ''
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [userProfile, setUserProfile] = useState(null);

    // Состояния для кастомных dropdown
    const [isBusinessTypeOpen, setIsBusinessTypeOpen] = useState(false);
    const [isTeamSizeOpen, setIsTeamSizeOpen] = useState(false);
    
    // Refs для dropdown
    const businessTypeRef = useRef(null);
    const teamSizeRef = useRef(null);

    // Новые состояния для видео
    const [videoWatched, setVideoWatched] = useState(false);
    const [videoProgress, setVideoProgress] = useState(0);
    
    // Refs для плеера
    const playerRef = useRef(null);
    const playerInitializedRef = useRef(false);
    const kinescopeApiReadyRef = useRef(false);
    const playerCreationInProgressRef = useRef(false);
    const hasSent30PercentRef = useRef(false);
    const totalWatchedTimeRef = useRef(0);
    const isPlayingRef = useRef(false);
    const lastPlayTimeRef = useRef(null);
    const videoDurationRef = useRef(0);

    const businessTypes = [
        { value: 'Автосервис', label: 'Автосервис' },
        { value: 'Магазин Автозапчастей', label: 'Магазин Автозапчастей' },
        { value: 'Автосервис и магазин автозапчастей', label: 'И то и другое' },
        { value: 'Иное', label: 'Иное' }
    ];

    const teamSizes = [
        { value: '1', label: 'Только я' },
        { value: '2-5', label: '2-5 человек' },
        { value: '6-10', label: '6-10 человек' },
        { value: '11+', label: '11 и более человек' }
    ];

    // Функция очистки плеера
    const cleanupPlayer = useCallback(() => {
        // Очищаем интервал обновления времени
        if (playerRef.current?.watchTimeInterval) {
            clearInterval(playerRef.current.watchTimeInterval);
            playerRef.current.watchTimeInterval = null;
        }
        
        // Уничтожаем плеер
        if (playerRef.current?.destroy) {
            try {
                playerRef.current.destroy();
            } catch (e) {
                console.warn('Ошибка при уничтожении плеера:', e);
            }
        }
        
        // Сбрасываем все рефы
        playerRef.current = null;
        playerInitializedRef.current = false;
        playerCreationInProgressRef.current = false;
        
        // Сбрасываем состояние воспроизведения
        isPlayingRef.current = false;
        lastPlayTimeRef.current = null;
    }, []);

    // Функция обновления времени просмотра
    const updateWatchedTime = useCallback(() => {
        if (isPlayingRef.current && lastPlayTimeRef.current) {
            const currentTime = Date.now();
            const timeDelta = (currentTime - lastPlayTimeRef.current) / 1000;
            totalWatchedTimeRef.current += timeDelta;
            lastPlayTimeRef.current = currentTime;
            
            // Проверяем 30% просмотра
            if (videoDurationRef.current > 0 && !hasSent30PercentRef.current) {
                const progress = (totalWatchedTimeRef.current / videoDurationRef.current) * 100;
                setVideoProgress(Math.min(progress, 100));
                
                if (progress >= 30) {
                    hasSent30PercentRef.current = true;
                    setVideoWatched(true);
                }
            }
        }
    }, []);

    // Настройка обработчиков событий плеера
    const setupPlayerEventHandlers = useCallback((player) => {
        // Удаляем старые обработчики если есть
        if (player._eventHandlers) {
            player._eventHandlers.forEach(handler => {
                player.off(handler.event, handler.callback);
            });
        }
        player._eventHandlers = [];

        const playHandler = () => {
            isPlayingRef.current = true;
            lastPlayTimeRef.current = Date.now();
            
            if (player.watchTimeInterval) {
                clearInterval(player.watchTimeInterval);
            }
            player.watchTimeInterval = setInterval(updateWatchedTime, 100);
        };

        const pauseHandler = async () => {
            if (isPlayingRef.current && lastPlayTimeRef.current) {
                isPlayingRef.current = false;
                updateWatchedTime();
                
                if (player.watchTimeInterval) {
                    clearInterval(player.watchTimeInterval);
                }
            }
        };

        const readyHandler = () => {
            player.getDuration().then(duration => {
                videoDurationRef.current = duration;
            }).catch(e => console.warn('Не удалось получить длительность', e));
        };

        const errorHandler = (error) => {
            console.error('Ошибка плеера:', error);
            if (isPlayingRef.current) {
                isPlayingRef.current = false;
                updateWatchedTime();
            }
        };

        player.on('play', playHandler);
        player.on('pause', pauseHandler);
        player.on('ready', readyHandler);
        player.on('error', errorHandler);

        // Сохраняем обработчики для возможности очистки
        player._eventHandlers = [
            { event: 'play', callback: playHandler },
            { event: 'pause', callback: pauseHandler },
            { event: 'ready', callback: readyHandler },
            { event: 'error', callback: errorHandler }
        ];
    }, [updateWatchedTime]);

    // Функция создания плеера Kinescope
    const createKinescopePlayer = useCallback((playerFactory) => {
        if (playerCreationInProgressRef.current) {
            return;
        }

        if (playerInitializedRef.current) {
            return;
        }
        
        // Очищаем предыдущий плеер если есть
        if (playerRef.current) {
            cleanupPlayer();
        }
        
        playerCreationInProgressRef.current = true;
        
        const containerId = 'onboarding-video-player';
        const container = document.getElementById(containerId);
        
        if (!container) {
            console.error('Контейнер для плеера не найден');
            playerCreationInProgressRef.current = false;
            return;
        }

        playerFactory.create(containerId, {
            url: 'https://kinescope.io/embed/g2LHhsBHMdJqnuw61J9koK',
            size: { width: '100%', height: '100%' },
            behavior: {
                autoPlay: false,
                muted: false
            }
        })
        .then((player) => {
            if (playerRef.current && playerRef.current !== player && playerRef.current.destroy) {
                try {
                    playerRef.current.destroy();
                } catch (e) {
                    console.warn('Ошибка при уничтожении предыдущего плеера:', e);
                }
            }
            
            playerRef.current = player;
            playerInitializedRef.current = true;
            playerCreationInProgressRef.current = false;
            
            setupPlayerEventHandlers(player);
        })
        .catch((error) => {
            console.error('Ошибка создания плеера:', error);
            playerCreationInProgressRef.current = false;
            // Сбрасываем флаг при ошибке, чтобы можно было попробовать снова
        });
    }, [cleanupPlayer, setupPlayerEventHandlers]);

    // Инициализация плеера Kinescope
    const initializeKinescopePlayer = useCallback(() => {
        if (playerInitializedRef.current) {
            return;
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
                console.error('Ошибка загрузки Kinescope API скрипта');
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
            }, 5000);
        }
    }, [createKinescopePlayer]);

    // Инициализация плеера при открытии шага 3 и очистка при уходе
    useEffect(() => {
        if (currentStep === 3) {
            // Даем время DOM обновиться
            const timer = setTimeout(() => {
                // Всегда сбрасываем флаги при входе на шаг 3
                playerInitializedRef.current = false;
                playerCreationInProgressRef.current = false;
                initializeKinescopePlayer();
            }, 100);
            
            return () => clearTimeout(timer);
        } else {
            // Если ушли с шага 3 - полностью очищаем плеер
            cleanupPlayer();
        }
    }, [currentStep, initializeKinescopePlayer, cleanupPlayer]);

    // Очистка при закрытии модального окна
    useEffect(() => {
        if (!isOpen) {
            cleanupPlayer();
        }
    }, [isOpen, cleanupPlayer]);

    // Очистка при размонтировании компонента
    useEffect(() => {
        return () => {
            cleanupPlayer();
        };
    }, [cleanupPlayer]);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (businessTypeRef.current && !businessTypeRef.current.contains(event.target)) {
                setIsBusinessTypeOpen(false);
            }
            if (teamSizeRef.current && !teamSizeRef.current.contains(event.target)) {
                setIsTeamSizeOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    // Загрузка текущего профиля при открытии
    useEffect(() => {
        if (isOpen && userId) {
            loadUserProfile();
        }
    }, [isOpen, userId]);

    const loadUserProfile = async () => {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`${API_BASE_URL}/user/profile`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            const data = await response.json();
            if (data.success) {
                setUserProfile(data.user);
                // Предзаполняем существующие данные
                setFormData(prev => ({
                    ...prev,
                    name: data.user.name || '',
                    surname: data.user.surname || '',
                    telegram: data.user.tg || '',
                    birthday: data.user.birthday ? data.user.birthday.split('T')[0] : '',
                    companyName: data.user.company?.name || ''
                }));
            }
        } catch (error) {
            console.error('Ошибка загрузки профиля:', error);
        }
    };

    // Обработчик изменения полей
    const handleInputChange = (e) => {
        const { name, value } = e.target;
            setFormData(prev => ({
                ...prev,
                [name]: value
        }));
        setError('');
    };

    const handleBusinessTypeToggle = () => {
        if (!isBusinessTypeOpen) {
            setIsTeamSizeOpen(false);
        }
        setIsBusinessTypeOpen(!isBusinessTypeOpen);
    };

    const handleTeamSizeToggle = () => {
        if (!isTeamSizeOpen) {
            setIsBusinessTypeOpen(false);
        }
        setIsTeamSizeOpen(!isTeamSizeOpen);
    };

    // Обработчик выбора типа бизнеса
    const handleBusinessTypeSelect = (value) => {
        setFormData(prev => ({
            ...prev,
            businessType: value
        }));
        setIsBusinessTypeOpen(false);
        setError('');
    };

    // Обработчик выбора размера команды
    const handleTeamSizeSelect = (value) => {
        setFormData(prev => ({
            ...prev,
            teamSize: value
        }));
        setIsTeamSizeOpen(false);
        setError('');
    };

    // Получение отображаемого значения для типа бизнеса
    const getBusinessTypeLabel = () => {
        const selected = businessTypes.find(type => type.value === formData.businessType);
        return selected ? selected.label : 'Выберите';
    };

    // Получение отображаемого значения для размера команды
    const getTeamSizeLabel = () => {
        const selected = teamSizes.find(size => size.value === formData.teamSize);
        return selected ? selected.label : 'Выберите';
    };

    // Валидация шага
    const validateStep = () => {
        switch (currentStep) {
            case 2:
                if (!formData.name.trim()) {
                    setError('Пожалуйста, укажите имя');
                    return false;
                }
                if (!formData.surname.trim()) {
                    setError('Пожалуйста, укажите фамилию');
                    return false;
                }
                if (!formData.birthday) {
                    setError('Пожалуйста, укажите дату рождения');
                    return false;
                }
                if (!formData.telegram) {
                    setError('Пожалуйста, укажите Telegram');
                    return false;
                }
                if (!formData.businessType) {
                    setError('Пожалуйста, выберите тип бизнеса');
                    return false;
                }
                if (!formData.teamSize) {
                    setError('Пожалуйста, выберите размер команды');
                    return false;
                }
                if (!formData.companyName.trim()) {
                    setError('Пожалуйста, укажите название компании');
                    return false;
                }
                break;
            case 3:
                break;
            default:
                break;
        }
        return true;
    };

    // Переход к следующему шагу
    const nextStep = () => {
        if (validateStep()) {
            setCurrentStep(currentStep + 1);
            setError('');
        }
    };

    // Переход к предыдущему шагу
    const prevStep = () => {
        setCurrentStep(currentStep - 1);
        setError('');
    };

    // Отправка всех данных
    const handleSubmit = async () => {
        setLoading(true);
        setError('');

        try {
            const token = localStorage.getItem('token');
        
            // Обновляем профиль с новыми данными
            const updateData = {
                name: formData.name,
                surname: formData.surname,
                tg: formData.telegram,
                birthday: formData.birthday,
                company_name: formData.companyName,
                business_type: formData.businessType,
                team_size: formData.teamSize
            };

            const response = await fetch(`${API_BASE_URL}/user/onboarding`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(updateData)
            });

            const data = await response.json();

            if (data.success) {
                onClose(true);
            } else {
                setError(data.message || 'Ошибка сохранения данных');
            }
        } catch (error) {
            console.error('Ошибка сохранения:', error);
            setError('Ошибка подключения к серверу');
        } finally {
            setLoading(false);
        }
    };

  if (!isOpen) return null;

    // Рендер шага 1
    const renderStep1 = () => (
        <div className="onboarding-step">
            <div className="step-content">
                <span className="step-title">Добро пожаловать в «Академию Автократии»!</span>
                <span className="step-description">
                    Это платформа, где владельцы автобизнеса прокачивают себя и команду, а главное: увеличивают чистую прибыль. Настроим ее под вас за 2 шага
                </span>
            </div>
        </div>
    );

    // Рендер шага 2
    const renderStep2 = () => (
        <div className="onboarding-step onboarding-step-2">
            <div className='step-header'>
                <span className='step-header-title'>Чуть больше о вас</span>
            </div>
            <div className="step-content">
                <div className="step-content">
                    {/* Личные данные */}
                    <div className="profile-fields-grid">
                        <div className="full-field section-title">Личные данные</div>
                        <div className="profile-field">
                            <label className="input-label">
                                Имя
                            </label>
                            <input
                                type="text"
                                name="name"
                                value={formData.name}
                                onChange={handleInputChange}
                                className="form-input"
                                placeholder="Введите имя"
                            />
                        </div>
                        <div className="profile-field">
                            <label className="input-label">
                                Фамилия
                            </label>
                            <input
                                type="text"
                                name="surname"
                                value={formData.surname}
                                onChange={handleInputChange}
                                className="form-input"
                                placeholder="Введите фамилию"
                            />
                        </div>

                        <div className="profile-field">
                            <label className="input-label">
                                Дата рождения
                            </label>
                            <input
                                type="date"
                                name="birthday"
                                value={formData.birthday}
                                onChange={handleInputChange}
                                className="form-input"
                                max={new Date().toISOString().split('T')[0]}
                                min="1950-01-01"
                            />
                        </div>

                        <div className="profile-field">
                            <label className="input-label">Телеграм</label>
                            <div className="telegram-input-wrapper">
                                <span className="telegram-prefix">@</span>
                                <input
                                    type="text"
                                    name="telegram"
                                    value={formData.telegram}
                                    onChange={handleInputChange}
                                    className="form-input"
                                    placeholder="username"
                                />
                            </div>
                        </div>

                        {/* Данные о бизнесе */}
                        <div className="full-field section-title">О бизнесе</div>

                        <div className="profile-field">
                            <label className="input-label">Тип бизнеса</label>
                            <div className="dropdown" ref={businessTypeRef}>
                                <button 
                                    className={`dropdown-toggle form-select ${isBusinessTypeOpen ? 'open' : ''}`}
                                    onClick={handleBusinessTypeToggle}
                                    style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"10px",textAlign:"left"}}
                                >
                                    {getBusinessTypeLabel()}
                                    <Icon 
                                        url={`/images/icons/arrow_down.svg`} 
                                        width="10px"
                                    />
                                </button>
                                {isBusinessTypeOpen && (
                                    <div className="dropdown-menu show" style={{width:"100%"}}>
                                        {businessTypes.map(type => (
                                            <div 
                                                key={type.value} 
                                                className="dropdown-item"
                                                onClick={() => handleBusinessTypeSelect(type.value)}
                                                style={{cursor:"pointer"}}
                                            >
                                                {type.label}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="profile-field">
                            <label className="input-label">Размер команды</label>
                            <div className="dropdown" ref={teamSizeRef}>
                                <button 
                                    className={`dropdown-toggle form-select ${isTeamSizeOpen ? 'open' : ''}`}
                                    onClick={handleTeamSizeToggle}
                                    style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"10px",textAlign:"left"}}
                                >
                                    {getTeamSizeLabel()}
                                    <Icon 
                                        url={`/images/icons/arrow_down.svg`} 
                                        width="10px"
                                    />
                                </button>
                                {isTeamSizeOpen && (
                                    <div className="dropdown-menu show" style={{width:"100%"}}>
                                        {teamSizes.map(size => (
                                            <div 
                                                key={size.value} 
                                                className="dropdown-item"
                                                onClick={() => handleTeamSizeSelect(size.value)}
                                                style={{cursor:"pointer"}}
                                            >
                                                {size.label}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="profile-field">
                            <label className="input-label">
                                Название компании
                            </label>
                            <input
                                type="text"
                                name="companyName"
                                value={formData.companyName}
                                onChange={handleInputChange}
                                className="form-input"
                                placeholder="Введите название компании"
                            />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );

    // Рендер шага 3: Видео
    const renderStep3 = () => (
        <div className="onboarding-step onboarding-step-3">
            <div className='step-header'>
                <span className='step-header-title'>С чего начнется ваш путь в Автократии?</span>
            </div>

            <div className="step-content">
                <span className="step-description">
                    Константин Волков — основатель Автократии, 18 лет в автобизнесе (сеть из 23 магазинов запчастей и 3 автосервисов).
                </span>
                <div style={{position: "relative", paddingTop: "56.25%", width: "100%"}}>
                    <div 
                        id="onboarding-video-player"
                        style={{
                            position: "absolute", 
                            width: "100%", 
                            height: "100%", 
                            top: "0", 
                            left: "0",
                            borderWidth: "0px",
                            borderRadius: "20px"
                        }}
                    />
                </div>
                <span className="step-description">
                    За 5 минут расскажет, как использовать портал на максимум, и почему это важно делать вместе с вашей командой.
                </span>
            </div>
        </div>
    );

    return (
        <div className="onboarding-modal-overlay">
            <div className="onboarding-modal-content">
                <div className='onboarding-img'>
                    <img className='computer-onboarding' src='/images/icons/onboarding/computer_onboarding.png' width={220} alt="Computer" />
                    <img className='person-onboarding' src='/images/icons/onboarding/person_onboarding.svg' alt="Person" />
                </div>

                <div className="onboarding-modal-body">
                    {currentStep === 1 && renderStep1()}
                    {currentStep === 2 && renderStep2()}
                    {currentStep === 3 && renderStep3()}

                    {error && (
                        <div className="error-message" style={{marginBottom:"20px"}}>{error}</div>
                    )}

                    <div className="onboarding-modal-footer">
                        <span className='onboarding-steps'>Шаг {currentStep} / 3</span>
                        <div className='onboarding-actions'>
                            {currentStep > 1 && (
                                <button 
                                    className="button button-gray button-normal"
                                    onClick={prevStep}
                                    disabled={loading}
                                >
                                    Назад
                                </button>
                            )}
                        
                            {currentStep < 3 ? (
                                <button 
                                    className="button button-primary-gradient button-normal"
                                    onClick={nextStep}
                                >
                                    Далее
                                </button>
                            ) : (
                                <div className="button-wrapper">
                                    <button 
                                        className="button button-primary-gradient button-normal button-end"
                                        onClick={!videoWatched ? null : handleSubmit}
                                        style={!videoWatched ? {
                                            background: `linear-gradient(to right, rgba(254, 199, 0, 1), rgba(190, 124, 0, 1) ${(videoProgress / 30) * 100}%, #cccccc ${(videoProgress / 30) * 100}%, #cccccc 100%)`,
                                            color: 'white',
                                            position: 'relative',
                                            overflow: 'hidden',
                                            cursor: 'not-allowed',
                                            transition: 'all 0.5s ease'
                                        } : {
                                            background: 'linear-gradient(135deg, rgba(254, 199, 0, 1), rgba(190, 124, 0, 1) 100%)',
                                            color: 'white',
                                            border: 'none',
                                            cursor: 'pointer',
                                            transition: 'all 0.5s ease'
                                        }}
                                    >
                                        {!videoWatched && (
                                            <div 
                                                style={{
                                                    position: 'absolute',
                                                    left: 0,
                                                    top: 0,
                                                    height: '100%',
                                                    width: `${(videoProgress / 30) * 100}%`,
                                                    background: 'linear-gradient(135deg, rgba(254, 199, 0, 1) 0%, rgba(190, 124, 0, 1) 100%)',
                                                    transition: 'width 0.3s ease',
                                                    zIndex: 1,
                                                    transition: 'all 0.5s ease'
                                                }}
                                            />
                                        )}
                                        <span style={{ position: 'relative', zIndex: 2, transition: 'all 0.5s ease' }}>
                                            Начать пользоваться
                                        </span>
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default OnboardingModal;