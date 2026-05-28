import React, { useState, useEffect } from 'react';
import './PaymentModal.css';
import Icon from '../../../UI/Icon/Icon';
import { API_BASE_URL } from '../../../../api/api';

const PaymentModal = ({ isOpen, onClose }) => {
    const [activeTab, setActiveTab] = useState('payment');
    const [subscriptionPlans, setSubscriptionPlans] = useState([]);
    const [paymentHistory, setPaymentHistory] = useState([]);
    const [cardData, setCardData] = useState(null);
    const [autoPayEnabled, setAutoPayEnabled] = useState(false);
    const [currentSubscriptionId, setCurrentSubscriptionId] = useState(null);
    const [isMainModalVisible, setIsMainModalVisible] = useState(true);
    const [updatingAutoPay, setUpdatingAutoPay] = useState(false);
    const [showConfirmModal, setShowConfirmModal] = useState(false);
    const [confirmStep, setConfirmStep] = useState(1);
    const [showChangeCardModal, setShowChangeCardModal] = useState(false);
    const [selectedPlan, setSelectedPlan] = useState(null);
    const [userUnlimited, setUserUnlimited] = useState(false);

    const [isMobile, setIsMobile] = useState(window.innerWidth <= 1024);
    const [isDataLoaded, setIsDataLoaded] = useState(false);

    const apiKey = 'E6U0CWeYZwBt9c5Cgli3xD3OATfGFMh6y8ZpDByN';
    
    useEffect(() => {
        const handleResize = () => {
            setIsMobile(window.innerWidth <= 1024);
        };

        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    // Получение platform_id из user данных
    const getPlatformId = () => {
        const userData = localStorage.getItem('user');
        if (userData) {
            const user = JSON.parse(userData);
            return user.id;
        }
        return null;
    };

    // Получение текущей активной подписки
    const getActiveSubscription = () => {
        return paymentHistory.find(sub => sub.is_active === true);
    };

    // Расчет новой даты окончания подписки
    const calculateNewEndDate = (planId) => {
        const activeSubscription = getActiveSubscription();
        const plan = subscriptionPlans.find(p => p.id === planId);
        if (!plan) return null;
        
        const startDate = activeSubscription 
            ? new Date(activeSubscription.end_date) 
            : new Date();
        
        const newEndDate = new Date(startDate);
        newEndDate.setDate(startDate.getDate() + plan.duration_days);
        
        return newEndDate;
    };

    // Получение текста для отображения даты окончания
    const getSubscriptionEndText = () => {
        const activeSubscription = getActiveSubscription();
        
        if (!activeSubscription) {
            return 'Нет активной подписки';
        }
        
        const endDate = new Date(activeSubscription.end_date);
        return `Подписка активна до ${formatDate(endDate)}`;
    };

    // Получение текста для выбранного тарифа
    const getSelectedPlanText = () => {
        if (!selectedPlan) return null;
        
        const endDate = calculateNewEndDate(selectedPlan.id);
        if (!endDate) return null;
        
        return `Подписка будет активна до ${formatDate(endDate)}`;
    };

    // Загрузка всех данных
    const loadAllData = async () => {
        setIsDataLoaded(false);
        try {
            const platformId = getPlatformId();
            if (!platformId) {
                console.error('Platform ID не найден');
                return;
            }

            // Загружаем тарифы и историю параллельно
            const [plansResponse, historyResponse] = await Promise.all([
                fetch(`https://api.club-avtokratiya.ru/w/subscription-plans?platform_id=${platformId}`, {
                    method: 'GET',
                    headers: {
                        'Content-Type': 'application/json',
                        'api-key': apiKey
                    }
                }),
                fetch(`https://api.club-avtokratiya.ru/w/subscriptions?platform_id=${platformId}&limit=12`, {
                    method: 'GET',
                    headers: {
                        'Content-Type': 'application/json',
                        'api-key': apiKey
                    }
                })
            ]);

            if (plansResponse.ok) {
                const plansData = await plansResponse.json();
                setSubscriptionPlans(plansData);
            }

            if (historyResponse.ok) {
                const historyData = await historyResponse.json();
                setPaymentHistory(historyData);
                
                // Находим последнюю запись с card_json (не пустым)
                const lastSubscriptionWithCard = historyData.find(sub => sub.card_json && Object.keys(sub.card_json).length > 0);
                if (lastSubscriptionWithCard) {
                    setCardData(lastSubscriptionWithCard.card_json);

                    // Находим активную подписку для определения статуса автоплатежа
                    const activeSubscription = historyData.find(sub => sub.is_active === true);
                    if (activeSubscription) {
                        setCurrentSubscriptionId(activeSubscription.id);
                        setAutoPayEnabled(activeSubscription.recurrent_enabled || false);
                    }
                }
            }
        } catch (error) {
            console.error('Ошибка загрузки данных:', error);
        } finally {
            setIsDataLoaded(true);
        }
    };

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
                setUserUnlimited(data.user.unlimited === true);
            }
        } catch (error) {
            console.error('Ошибка загрузки профиля:', error);
        }
    };

    // Обновление статуса автоплатежа
    const updateAutoPay = async (value) => {
        setUpdatingAutoPay(true);
        try {
            const platformId = getPlatformId();
            if (!platformId) {
                console.error('Platform ID не найден');
                return;
            }

            const response = await fetch(`https://api.club-avtokratiya.ru/w/subscriptions`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'api-key': apiKey
                },
                body: JSON.stringify({
                    platform_id: platformId.toString(),
                    action: 'auto_pay',
                    value: value
                })
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            setAutoPayEnabled(data.recurrent_enabled);
        } catch (error) {
            console.error('Ошибка обновления автоплатежа:', error);
        } finally {
            setUpdatingAutoPay(false);
        }
    };

    // Создание платежа
    const createPayment = async () => {
        setUpdatingAutoPay(true);
        try {
            const platformId = getPlatformId();
            if (!platformId) {
                console.error('Platform ID не найден');
                return;
            }

            // Получаем текущий URL для редиректа
            const currentUrl = window.location.href;

            const response = await fetch(`https://api.club-avtokratiya.ru/w/app/payments/yookassa/create`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'api-key': apiKey
                },
                body: JSON.stringify({
                    platform_id: platformId,
                    subscription_plan_id: selectedPlan?.id || 1,
                    redirect_url: currentUrl
                })
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            
            if (data.pay_url) {
                // Перенаправляем на страницу оплаты
                window.location.href = data.pay_url;
            }
        } catch (error) {
            console.error('Ошибка создания платежа:', error);
        } finally {
            setUpdatingAutoPay(false);
        }
    };

    // Обработчик выбора тарифа
    const handleSelectPlan = (plan) => {
        if (selectedPlan?.id === plan.id) {
            setSelectedPlan(null);
        } else {
            setSelectedPlan(plan);
        }
    };

    // Обработчик нажатия на переключатель автоплатежа
    const handleAutoPayToggle = () => {
        if (autoPayEnabled) {
            // Если автоплатеж включен - показываем подтверждение
            setConfirmStep(1);
            setIsMainModalVisible(false);
            setShowConfirmModal(true);
        } else {
            // Если автоплатеж выключен - включаем без подтверждения
            updateAutoPay(true);
        }
    };

    // Подтверждение выключения автоплатежа
    const handleConfirmDisable = () => {
        if (confirmStep === 1) {
            setConfirmStep(2);
        } else {
            // Второй шаг - выключаем автоплатеж
            updateAutoPay(false);
            setShowConfirmModal(false);
            setIsMainModalVisible(true);
            setConfirmStep(1);
        }
    };

    // Закрытие модального окна подтверждения
    const handleCloseConfirmModal = () => {
        setShowConfirmModal(false);
        setIsMainModalVisible(true);
        setConfirmStep(1);
    };

    useEffect(() => {
        if (isOpen) {
            loadAllData();
            loadUserProfile();
            setSelectedPlan(null); // Сбрасываем выбранный тариф при открытии
        }
    }, [isOpen]);

    const handleClose = () => {
        if (!showConfirmModal) {
            onClose();
        }
    };

    // Открытие мodalного окна смены карты
    const handleChangeCard = () => {
        setIsMainModalVisible(false);
        setShowChangeCardModal(true);
    };

    const handleCloseChangeCardModal = () => {
        setShowChangeCardModal(false);
        setIsMainModalVisible(true);
    };

    if (!isOpen) return null;
    if (!isDataLoaded) return null;

    const formatPrice = (price, currency) => {
        return new Intl.NumberFormat('ru-RU', {
            style: 'currency',
            currency: currency,
            minimumFractionDigits: 0,
            maximumFractionDigits: 0
        }).format(price);
    };

    // Форматирование даты
    const formatDate = (dateString) => {
        if (!dateString) return '—';
        const date = new Date(dateString);
        return date.toLocaleDateString('ru-RU', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
    };

    // Получение статуса подписки
    const getStatusText = (subscription) => {
        if (subscription.is_active) {
            return 'Активна';
        }
        return 'Завершена';
    };

    const getStatusClass = (subscription) => {
        if (subscription.is_active) {
            return 'status-active';
        }
        return 'status-expired';
    };

    const getPlanName = (startDate, endDate) => {
        if (!startDate || !endDate) return '—';
        
        const start = new Date(startDate);
        const end = new Date(endDate);
        const diffTime = Math.abs(end - start);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        if (diffDays === 30) return 'Подписка на 1 месяц';
        if (diffDays === 90) return 'Подписка на 3 месяца';
        if (diffDays === 365) return 'Подписка на 1 год';
        return `Подписка на ${diffDays} дней`;
    };

    // Маскирование номера карты
    const getMaskedCardNumber = (cardData) => {
        if (!cardData || !cardData.first6 || !cardData.last4) return '—';
        const first6 = cardData.first6;
        const last4 = cardData.last4;
        return `${first6}******${last4}`;
    };

    return (
        <>
            {/* Основное модальное окно */}
            {isMainModalVisible && (
                <div className="modal-overlay" onMouseDown={handleClose}>
                    <div className="modal-content payment-modal" style={{maxWidth: "750px"}} onMouseDown={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2 className="modal-title">Тариф и оплата</h2>
                            <button className="close-button" onClick={handleClose}>
                                <Icon width="30px" height="30px" url='/images/icons/close.svg'/>
                            </button>
                        </div>

                        <div className="modal-body">
                            {/* Тумблер */}
                            {!userUnlimited && (
                                <div className="type-toggle">
                                    <button 
                                        type="button"
                                        className={`toggle-option ${activeTab === 'requisites' ? 'active' : ''}`}
                                        onClick={() => setActiveTab('requisites')}
                                        style={{padding: isMobile && "9px"}}
                                    >
                                        Реквизиты
                                    </button>
                                    <button 
                                        type="button"
                                        className={`toggle-option ${activeTab === 'payment' ? 'active' : ''}`}
                                        onClick={() => setActiveTab('payment')}
                                        style={{padding: isMobile && "9px"}}
                                    >
                                        {isMobile ? "Оплата" : "Оплата подписки"}
                                    </button>
                                    <button 
                                        type="button"
                                        className={`toggle-option ${activeTab === 'history' ? 'active' : ''}`}
                                        onClick={() => setActiveTab('history')}
                                        style={{padding: isMobile && "9px"}}
                                    >
                                        {isMobile ? "История" : "История платежей"}
                                    </button>
                                </div>
                            )}

                            {/* Контент вкладок */}
                            <div className="payment-content">
                                {/* Реквизиты - данные карты из последней подписки */}
                                {activeTab === 'requisites' && (
                                    <div className="tab-content">
                                        {cardData ? (
                                            <>
                                                <div className="requisites-info">
                                                    <div className='requisites-title'>
                                                        Информация о карте
                                                    </div>
                                                    <div className="form-group card-input-wrapper">
                                                        <label className="input-label">Номер карты</label>
                                                        <div className="card-input-container" onClick={handleChangeCard}>
                                                            <input
                                                                className='form-input'
                                                                type="text"
                                                                name="name"
                                                                value={getMaskedCardNumber(cardData)}
                                                                readOnly
                                                            />
                                                            <Icon url='/images/icons/pencil.svg' width={16} height={16} className="edit-icon"/>
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="auto-pay-toggle">
                                                    <div className="auto-pay-info">
                                                        <span className="auto-pay-label">Автоплатеж</span>
                                                        <span className="auto-pay-description">
                                                            {autoPayEnabled 
                                                                ? 'Автоматическое списание средств включено' 
                                                                : 'Автоматическое списание средств отключено'}
                                                        </span>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        className={`toggle-switch ${autoPayEnabled ? 'active' : ''}`}
                                                        onClick={handleAutoPayToggle}
                                                        disabled={updatingAutoPay}
                                                    >
                                                        <span className="toggle-slider"></span>
                                                    </button>
                                                </div>
                                            </>
                                        ) : (
                                            <div className="not-found">
                                                <p>Реквизиты появятся после первой оплаты</p>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* Оплата подписки */}
                                {activeTab === 'payment' && (
                                    <div className="tab-content">
                                        <div className="subscription-plans" style={userUnlimited ? { marginTop: '0px'} : {}}>
                                            {subscriptionPlans.map((plan) => {
                                                const isSelected = selectedPlan?.id === plan.id;
                                                
                                                return (
                                                    <div 
                                                        key={plan.id}
                                                        className={`plan-card ${isSelected ? 'selected' : ''}`}
                                                        onClick={() => !userUnlimited && handleSelectPlan(plan)}
                                                    >
                                                        <span className="plan-title">{plan.title}</span>
                                                        <div className="plan-price">
                                                            {formatPrice(plan.price, plan.currency)}
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                        
                                        {/* Информация о подписке и кнопка оплаты */}
                                        <div className="payment-footer">
                                            <div>
                                                {userUnlimited ? (
                                                    <span className="subscription-info-text">
                                                        У вас безлимитный доступ ко всем материалам
                                                    </span>
                                                ) : (
                                                    <>
                                                        {selectedPlan ? (
                                                            <span className="subscription-info-text">
                                                                {getSelectedPlanText()}
                                                            </span>
                                                        ) : (
                                                            <span className="subscription-info-text">
                                                                {getSubscriptionEndText()}
                                                            </span>
                                                        )}
                                                    </>
                                                )}
                                            </div>
                                            {!userUnlimited && (
                                                <button
                                                    className={`button-normal button button-primary-gradient ${!selectedPlan ? 'disabled' : ''}`}
                                                    onClick={createPayment}
                                                    disabled={!selectedPlan || updatingAutoPay}
                                                >
                                                    Выбрать
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {/* История платежей */}
                                {activeTab === 'history' && (
                                    <div className="tab-content">
                                        <div className="history-container">
                                            {paymentHistory.length === 0 || (paymentHistory.length === 1 && Object.keys(paymentHistory[0]).length === 0) ? (
                                                <div className="not-found">
                                                    <p>История платежей пуста</p>
                                                </div>
                                            ) : (
                                                <table className="history-table">
                                                    <thead>
                                                        <tr>
                                                            <th>Тариф</th>
                                                            <th>Дата начала</th>
                                                            <th>Дата окончания</th>
                                                            <th>Статус</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {paymentHistory.map((subscription) => (
                                                            <tr key={subscription.id}>
                                                                <td>{getPlanName(subscription.start_date, subscription.end_date)}</td>
                                                                <td>{formatDate(subscription.start_date)}</td>
                                                                <td>{formatDate(subscription.end_date)}</td>
                                                                <td>
                                                                    <span className={`status-badge ${getStatusClass(subscription)}`}>
                                                                        {getStatusText(subscription)}
                                                                    </span>
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Модальное окно подтверждения выключения автоплатежа */}
            {showConfirmModal && (
                <div className="modal-overlay" onMouseDown={handleCloseConfirmModal}>
                    <div className="modal-content confirm-modal" style={{maxWidth: "600px"}} onMouseDown={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2 className="modal-title">
                                {confirmStep === 1 ? 'Вы уверены, что хотите выключить автоплатеж?' : 'Вы точно уверены?'}
                            </h2>
                            <button className="close-button" onClick={handleCloseConfirmModal}>
                                <Icon width="30px" height="30px" url='/images/icons/close.svg'/>
                            </button>
                        </div>

                        <div className="modal-body">
                            {confirmStep === 1 ? (
                                <>
                                    <p className="confirm-text">
                                        После отключения автоплатежа подписка <b>не продлится</b> автоматически.
                                    </p>
                                    <p className="confirm-text">
                                        Когда текущий оплаченный период закончится, доступ к платформе будет <b>остановлен</b>.
                                    </p>
                                    <p className="confirm-text">
                                        Также будет <b>утерян</b> ваш прогресс обучения и прогресс всех ваших сотрудников на платформе.
                                    </p>
                                    <p className="confirm-text">
                                        Чтобы сохранить доступ ко всем материалам и не потерять результаты обучения, оставьте автоплатеж <b>включенным</b>.
                                    </p>
                                </>
                            ) : (
                                <p className="confirm-text">
                                    Когда текущий оплаченный период закончится, доступ к платформе будет <b>остановлен</b>.
                                </p>
                            )}

                            <div className="confirm-buttons">
                                <button 
                                    className="button button-white button-normal"
                                    onClick={handleCloseConfirmModal}
                                >
                                    Закрыть
                                </button>
                                <button 
                                    className="button button-primary-gradient button-normal"
                                    onClick={handleConfirmDisable}
                                >
                                    {confirmStep === 1 ? 'Выключить автоплатеж' : 'Все равно выключить'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Модальное окно смены реквизитов */}
            {showChangeCardModal && (
                <div className="modal-overlay" onMouseDown={() => handleCloseChangeCardModal(false)}>
                    <div className="modal-content change-card-modal" style={{maxWidth: "600px"}} onMouseDown={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2 className="modal-title">Смена реквизитов</h2>
                            <button className="close-button" onClick={() => handleCloseChangeCardModal(false)}>
                                <Icon width="30px" height="30px" url='/images/icons/close.svg'/>
                            </button>
                        </div>

                        <div className="modal-body">
                            <p className="confirm-text">
                                Чтобы сменить реквизиты, оплатите следующий месяц подписки с новой карты.
                            </p>
                            <p className="confirm-text">
                                Новый оплаченный период начнет действовать сразу после окончания текущего.
                            </p>

                            <div className="confirm-buttons">
                                <button 
                                    className="button button-white button-normal"
                                    onClick={() => handleCloseChangeCardModal(false)}
                                >
                                    Закрыть
                                </button>
                                <button 
                                    className="button button-primary-gradient button-normal"
                                    onClick={() => createPayment()}
                                >
                                    Оплатить
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default PaymentModal;