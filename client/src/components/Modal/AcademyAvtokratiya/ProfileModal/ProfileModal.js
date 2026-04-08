import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './ProfileModal.css';
import Icon from '../../../UI/Icon/Icon';
import { API_BASE_URL } from '../../../../api/api';

const ProfileModal = ({ isOpen, onClose, user, onLogout }) => {
  const navigate = useNavigate();
  const [profileData, setProfileData] = useState({
    name: '',
    surname: '',
    company_name: '',
    login: '',
    birthday: '',
    tg: '',
    nickname: '',
    positions: [],
    unsubscription_until: ''
  });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [tg, setTg] = useState('');
  const [passwordStep, setPasswordStep] = useState(0); // 0: не активен, 1: ввод пароля, 2: ввод кода
  const [passwordData, setPasswordData] = useState({
    newPassword: '',
    confirmPassword: '',
    verificationCode: ''
  });
  const [showTgModal, setShowTgModal] = useState(false);

  // Проверяем является ли пользователь LPR
  const isLPR = user?.positions?.some(position => position?.name === 'lpr');
  const imageBaseUrl = 'https://academy-avtokratiya.storage.yandexcloud.net';

  useEffect(() => {
    if (isOpen && user) {
      loadUserProfile();
      setMessage('');
    }
  }, [isOpen, user]);

  const loadUserProfile = async () => {
    setLoading(true);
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
        setProfileData({
          name: data.user.name || '',
          surname: data.user.surname || '',
          company_name: data.user.company?.name || '',
          login: data.user.login || '',
          birthday: data.user.birthday ? data.user.birthday.split('T')[0] : '',
          tg: data.user.tg || '',
          nickname: data.user.nickname || '',
          positions: data.user.positions || [],
          unsubscription_until: (data.user.unsubscription_until === '31.12.3000' ? ' навсегда' : 'до ' + data.user.unsubscription_until) || 'Не активна'
        });
        setTg(data.user.tg || '');
      } else {
        setMessage('Ошибка загрузки профиля');
      }
    } catch (error) {
      console.error('Ошибка загрузки профиля:', error);
      setMessage('Ошибка подключения к серверу');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setProfileData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handlePasswordInputChange = (e) => {
    const { name, value } = e.target;
    setPasswordData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage('');

    try {
      const token = localStorage.getItem('token');
      
      // Формируем данные для отправки в формате JSON
      const updateData = {
        name: profileData.name,
        surname: profileData.surname,
        tg: profileData.tg,
        nickname: profileData.nickname,
        birthday: profileData.birthday,
        company_name: profileData.company_name
      };

      console.log('Отправляемые данные:', updateData);

      const response = await fetch(`${API_BASE_URL}/user/profile`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(updateData)
      });

      const data = await response.json();
      console.log('Ответ сервера:', data);

      if (data.success) {
        setMessage('Профиль успешно обновлен');
        // Обновляем локальное состояние
        if (data.user) {
          setProfileData(prev => ({
            ...prev,
            name: data.user.name || prev.name,
            surname: data.user.surname || prev.surname,
            tg: data.user.tg || prev.tg,
            nickname: data.user.nickname || prev.nickname,
            birthday: data.user.birthday ? data.user.birthday.split('T')[0] : prev.birthday,
            company_name: data.user.company?.name || data.user.company_name || prev.company_name
          }));
        }

        // Обновляем только поле name в localStorage
        try {
          const userDataStr = localStorage.getItem('user');
          if (userDataStr) {
            const userData = JSON.parse(userDataStr);
            userData.name = data.user?.name || profileData.name;
            userData.surname = data.user?.surname || profileData.surname;
            userData.birthday = profileData.birthday || userData.birthday;
            localStorage.setItem('user', JSON.stringify(userData));
          }
        } catch (localStorageError) {
          console.error('Ошибка обновления localStorage:', localStorageError);
        }
        setTimeout(() => {
          window.location.reload();
        }, 1000);
      } else {
        setMessage(data.message || 'Ошибка обновления профиля');
      }
    } catch (error) {
      console.error('Ошибка обновления профиля:', error);
      setMessage('Ошибка подключения к серверу');
    } finally {
      setSaving(false);
    }
  };

  const handleStartPasswordChange = async () => {
    if (!tg || tg.trim() === '') {
      setMessage('Заполните поле Телеграм для смены пароля');
      return;
    }

    try {
      // Проверяем, есть ли у пользователя chat_id
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/user/check-telegram-chat`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();

      if (data.hasActiveChat) {
        // Если chat_id есть, переходим к вводу пароля
        setPasswordStep(1);
        setPasswordData({
          newPassword: '',
          confirmPassword: '',
          verificationCode: ''
        });
        setMessage('');
        setShowTgModal(false);
      } else {
        // Если chat_id нет, просим пользователя создать чат с tg-ботом      
        setShowTgModal(true);
      }
    } catch (error) {
      console.error('Ошибка проверки Телеграм чата:', error);
      setMessage('Ошибка проверки статуса Телеграм');
    } finally {
      setLoading(false);
    }
  };

  // Запрос кода подтверждения (шаг 1)
  const requestPasswordCode = async () => {
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setMessage('Пароли не совпадают');
      return;
    }

    setLoading(true);
    setMessage('');

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/user/password/request-change`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          newPassword: passwordData.newPassword
        })
      });

      const data = await response.json();

      if (data.success) {
        setPasswordStep(2);
        setMessage('Код подтверждения успешно отправлен в Телеграм. Проверьте сообщения.');
      } else {
        setMessage(data.message || 'Ошибка отправки кода');
      }
    } catch (error) {
      console.error('Ошибка запроса смены пароля:', error);
      setMessage('Ошибка подключения к серверу');
    } finally {
      setLoading(false);
    }
  };

  // Подтверждение пароля с кодом (шаг 2)
  const confirmPasswordChange = async () => {
    if (!passwordData.verificationCode || passwordData.verificationCode.length !== 6) {
      setMessage('Введите 6-значный код из Телеграм');
      return;
    }

    setLoading(true);
    setMessage('');

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/user/password/confirm-change`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          verificationCode: passwordData.verificationCode
        })
      });

      const data = await response.json();

      if (data.success) {
        setMessage('Пароль успешно изменен!');
        setPasswordStep(0);
        setPasswordData({
          newPassword: '',
          confirmPassword: '',
          verificationCode: ''
        });
      } else {
        setMessage(data.message || 'Неверный код подтверждения');
      }
    } catch (error) {
      console.error('Ошибка подтверждения пароля:', error);
      setMessage('Ошибка подключения к серверу');
    } finally {
      setLoading(false);
    }
  };

  // Отмена смены пароля
  const cancelPasswordChange = () => {
    setPasswordStep(0);
    setPasswordData({
      newPassword: '',
      confirmPassword: '',
      verificationCode: ''
    });
    setMessage('');
  };

  const handleClose = () => {
    setPasswordStep(0);
    setMessage('');
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onMouseDown={handleClose}>
      <div className="modal-content" onMouseDown={(e) => e.stopPropagation()}>
        
        <div className="modal-header">
          <h2 className="modal-title">
            {showTgModal ? 'Начните диалог с ботом' : 'Профиль'}
          </h2>
          <button 
            className="close-button" 
            onClick={handleClose}
          >
            <Icon width="30px" height="30px" url='/images/icons/close.svg'/>
          </button>
        </div>

        <div className="modal-body">
          {showTgModal ? (
            <div>
              <div className="telegram-instructions">
                <p>Для смены пароля необходимо начать диалог с Телеграм-ботом Академии Автократии.</p>
              </div>
              
              <div className="telegram-steps">
                <strong>Инструкция:</strong>
                <ol>
                  <li>Перейдите к тг-боту @AcademyAvtokratiyaBot или нажмите «Открыть Телеграм».</li>
                  <li>В боте нажмите кнопку «Старт» или введите команду /start.</li>
                  <li>Вернитесь на платформу и попробуйте снова.</li>
                </ol>
              </div>
              
              <div className='profile-footer'>
                <button 
                  className="button button-normal button-white"
                  onClick={() => setShowTgModal(false)}
                >
                  Назад
                </button>
                <button 
                  className="button button-normal button-primary-gradient"
                  onClick={() => {
                    window.open('https://t.me/AcademyAvtokratiyaBot', '_blank');
                  }}
                >
                  Открыть Телеграм
                </button>
              </div>
            </div>
          ) : (
            <>
              {passwordStep === 0 ? (
                // Основная информация профиля
                <>
                  <div className="profile-fields-grid">
                    <div className='username-field'>
                      <img 
                          style={{borderRadius: "20px"}} 
                          src={`${imageBaseUrl}/users/${profileData.id}.png`}
                          width="60px" 
                          height="60px"
                          onError={(e) => {
                            e.target.onerror = null;
                            e.target.src = `${imageBaseUrl}/users/profile_default.svg`;
                          }}
                        />
                      <div className="profile-field">
                        <label className="input-label">
                          Имя на сайте
                        </label>
                        <input
                          type="text"
                          name="nickname"
                          value={profileData.nickname}
                          onChange={handleInputChange}
                          className="form-input"
                          placeholder="Придумайте никнейм"
                          required
                        />
                        <span style={{padding: "5px 0px 10px 21px"}}>Будет отображаться в Рейтингах и обсуждениях под уроками</span>
                      </div>
                    </div>

                    <div className='full-field section-title'>Личные данные</div>

                    <div className="profile-field">
                      <label className="input-label">Имя</label>
                      <input
                        type="text"
                        name="name"
                        value={profileData.name}
                        onChange={handleInputChange}
                        className="form-input"
                        placeholder="Введите имя"
                        readOnly={!isLPR}
                        required
                      />
                    </div>

                    <div className="profile-field">
                      <label className="input-label">Фамилия</label>
                      <input
                        type="text"
                        name="surname"
                        value={profileData.surname}
                        onChange={handleInputChange}
                        className="form-input"
                        placeholder="Введите фамилию"
                        readOnly={!isLPR}
                        required
                      />
                    </div>

                    <div className="profile-field">
                      <label className="input-label">
                        {isLPR ? 'Роль' : 'Должность'}
                      </label>
                      
                      {profileData.positions && profileData.positions.length === 1 ? (
                        <input
                          type="text"
                          value={profileData.positions[0].ru_name || ''}
                          className="form-input"
                          readOnly
                        />
                      ) : (
                        <div className="positions-container">
                          {profileData.positions && profileData.positions.length > 1 ? (
                            <div className="positions-list">
                              {profileData.positions.map((position, index) => (
                                <div key={index} className="position-item">
                                  {position.ru_name}
                                </div>
                              ))}
                            </div>
                          ) : (
                            <input
                              type="text"
                              value="Должность не указана"
                              className="form-input"
                              readOnly
                              required
                            />
                          )}
                        </div>
                      )}
                    </div>

                    <div className="profile-field">
                      <label className="input-label">Компания</label>
                      <input
                        type="text"
                        name="company_name"
                        value={profileData.company_name}
                        onChange={handleInputChange}
                        className="form-input"
                        placeholder="Введите название компании"
                        readOnly={!isLPR}
                        required
                      />
                    </div>

                    <div className="profile-field full-field">
                      <label className="input-label">Дата рождения</label>
                      <input
                        type="date"
                        name="birthday"
                        value={profileData.birthday}
                        className="form-input"
                        onChange={handleInputChange}
                        placeholder="Выберите дату рождения"
                        max={new Date().toISOString().split('T')[0]}
                        min="1950-01-01"
                        required
                        style={{width: "-webkit-fill-available"}}
                      />
                    </div>

                    <div className='full-field section-title'>Данные для входа</div>

                    <div className="profile-field">
                      <label className="input-label">Логин</label>
                      <input
                        type="text"
                        value={profileData.login}
                        className="form-input"
                        readOnly
                        required
                      />
                    </div>
                    
                    {isLPR && (
                      <div className="profile-field">
                        <label className="input-label">Пароль</label>
                        <button
                          style={{width: "100%", display: "block"}}
                          className="button button-normal button-white button-white"
                          onClick={handleStartPasswordChange}
                        >
                          Сменить пароль
                        </button>
                      </div>
                    )}

                    {isLPR && (
                      <div className="profile-field full-field">
                        <label className="input-label">Телеграм</label>
                        <div className="telegram-input-wrapper">
                          <span className="telegram-prefix">@</span>
                          <input
                            type="text"
                            name="tg"
                            value={profileData.tg}
                            className="form-input"
                            onChange={handleInputChange}
                            placeholder="Введите свой ник в Телеграм"
                            readOnly={!isLPR}
                            required
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {message && (
                    <div style={{marginTop: "20px"}} className={`profile-message ${message.includes('успешно') ? 'success-message' : 'error-message'}`}>
                      {message}
                    </div>
                  )}

                  {/* Кнопки действий */}
                  <div className="profile-footer">
                    <button 
                      style={{padding: "13px 40px"}}
                      className="button button-primary-gradient button-normal"
                      onClick={handleSave}
                      disabled={saving}
                    >
                      {saving ? 'Сохранение...' : 'Сохранить'}
                    </button>
                  </div>
                </>
              ) : (
                // Форма смены пароля (шаг 1 или 2)
                <div>
                  {passwordStep === 1 ? (
                    // Шаг 1: Ввод нового пароля
                    <div className="password-step-1">
                      <div className="form-group">
                        <label className="input-label">Новый пароль</label>
                        <input
                          type="password"
                          name="newPassword"
                          value={passwordData.newPassword}
                          onChange={handlePasswordInputChange}
                          className="form-input"
                          disabled={loading}
                          required
                        />
                      </div>

                      <div className="form-group">
                        <label className="input-label">Подтвердите пароль</label>
                        <input
                          type="password"
                          name="confirmPassword"
                          value={passwordData.confirmPassword}
                          onChange={handlePasswordInputChange}
                          className="form-input"
                          placeholder="Повторите пароль"
                          disabled={loading}
                          required
                        />
                      </div>

                      <div style={{marginTop: "20px"}} className='profile-message warning-message'>
                        После нажатия «Получить код» вы получите 6-значный код в Телеграм.
                        Введите этот код на следующем шаге для подтверждения.
                      </div>

                      {message && (
                        <div style={{marginTop: "20px"}} className={`password-message ${message.includes('успешно') ? 'success-message' : 'error-message'}`}>
                          {message}
                        </div>
                      )}

                      <div className='profile-footer'>
                        <button 
                          className="button button-white button-normal"
                          onClick={cancelPasswordChange}
                          disabled={loading}
                        >
                          Отмена
                        </button>
                        <button 
                          className="button button-primary-gradient button-normal"
                          onClick={requestPasswordCode}
                          disabled={loading}
                        >
                          {loading ? 'Отправка...' : 'Получить код'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    // Шаг 2: Ввод кода подтверждения
                    <div className="password-step-2">
                      <div className="form-group">
                        <label className="input-label">Код из Телеграм</label>
                        <input
                          type="text"
                          name="verificationCode"
                          value={passwordData.verificationCode}
                          onChange={handlePasswordInputChange}
                          className="form-input"
                          placeholder="Введите 6-значный код"
                          maxLength="6"
                          minLength="6"
                          disabled={loading}
                        />
                      </div>

                      {message && (
                        <div style={{marginTop: "20px"}} className={`password-message ${message.includes('успешно') ? 'success-message' : 'error-message'}`}>
                          {message}
                        </div>
                      )}

                      <div className='profile-footer'>
                        <button 
                          className="button button-normal button-white"
                          onClick={() => {setPasswordStep(1); setMessage('')}}
                          disabled={loading}
                        >
                          Назад
                        </button>
                        <button 
                          className="button button-normal button-primary-gradient"
                          onClick={confirmPasswordChange}
                          disabled={loading}
                        >
                          {loading ? 'Подтверждение...' : 'Подтвердить'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProfileModal;