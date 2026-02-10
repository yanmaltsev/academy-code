import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './ProfileModal.css';
import CustomTooltip from '../UI/CustomTooltip/CustomTooltip';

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
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');

  // Проверяем является ли пользователь LPR
  const isLPR = user?.positions?.some(position => position?.name === 'lpr');

  useEffect(() => {
    if (isOpen && user) {
      loadUserProfile();
      setMessage('');
      if (user?.id) {
        loadProfilePhoto(user.id);
      }
    }
  }, [isOpen, user]);

  const loadProfilePhoto = (userId) => {
    // Загружаем фото из public/images/profile
    const photoUrl = `/images/profile/${userId}.jpg`;
    
    // Создаем изображение для проверки существования
    const img = new Image();
    img.onload = () => {
      setPreviewUrl(photoUrl + '?t=' + new Date().getTime()); // Добавляем timestamp для избежания кеширования
    };
    img.onerror = () => {
      // Если фото не существует, используем заглушку
      setPreviewUrl('/images/profile/default.jpg');
    };
    img.src = photoUrl;
  };

  const loadUserProfile = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/user/profile', {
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
          birthday: data.user.birthday || '',
          tg: data.user.tg || '',
          nickname: data.user.nickname || '',
          positions: data.user.positions || [],
          unsubscription_until: (data.user.unsubscription_until === '31.12.3000' ? ' навсегда' : 'до ' + data.user.unsubscription_until) || 'Не активна'
        });
        setTg(data.user.tg);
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

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Проверяем тип файла
    if (!file.type.match('image.*')) {
      setMessage('Пожалуйста, выберите изображение');
      return;
    }

    // Проверяем размер файла (макс 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setMessage('Размер файла не должен превышать 5MB');
      return;
    }

    setSelectedFile(file);

    // Создаем превью
    const reader = new FileReader();
    reader.onloadend = () => {
      setPreviewUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage('');

    try {
      const token = localStorage.getItem('token');
      
      // Формируем FormData для отправки файла
      const formData = new FormData();
      formData.append('name', profileData.name);
      formData.append('surname', profileData.surname);
      formData.append('tg', profileData.tg);
      formData.append('nickname', profileData.nickname);
      formData.append('birthday', profileData.birthday);
      formData.append('company_name', profileData.company_name);
      
      // Если выбран файл, добавляем его
      if (selectedFile) {
        formData.append('profilePhoto', selectedFile);
      }

      const response = await fetch('http://localhost:5000/api/user/profile', {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        body: formData
      });

      const data = await response.json();

      if (data.success) {
        setMessage('Профиль успешно обновлен');
        setSelectedFile(null);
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
      setMessage('Заполните поле Telegram для смены пароля');
      return;
    }

    try {
      // Проверяем, есть ли у пользователя chat_id
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/user/check-telegram-chat', {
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
      console.error('Ошибка проверки Telegram чата:', error);
      setMessage('Ошибка проверки статуса Telegram');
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
      const response = await fetch('http://localhost:5000/api/user/password/request-change', {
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
        setMessage('Код подтверждения успешно отправлен в Telegram. Проверьте сообщения.');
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
      setMessage('Введите 6-значный код из Telegram');
      return;
    }

    setLoading(true);
    setMessage('');

    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/user/password/confirm-change', {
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
    <div className="modal-overlay modal-overlay-profile" onMouseDown={handleClose}>
      <div className="modal-content profile-modal" onMouseDown={(e) => e.stopPropagation()}>
        
        <div className="modal-header">
          <h2 className="modal-title">
            {showTgModal ? 'Начните диалог с ботом' : 'Профиль'}
          </h2>
          <button className="close-button" onClick={handleClose}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
        </div>

        <div className="profile-info">
          {showTgModal ? (
            <div>
              <div className="telegram-instructions">
                <p>Для смены пароля необходимо начать диалог с Telegram-ботом Академии Автократии.</p>
              </div>
              
              <div className="telegram-steps">
                <strong>Инструкция:</strong>
                <ol>
                  <li>Перейдите к тг-боту @AcademyAvtokratiyaBot или нажмите «Открыть Telegram».</li>
                  <li>В боте нажмите кнопку «Старт» или введите команду /start.</li>
                  <li>Вернитесь на платформу и попробуйте снова.</li>
                </ol>
              </div>
              
              <div className='profile-footer'>
                <div className="profile-actions">
                  <button 
                    className="button button-white"
                    onClick={() => setShowTgModal(false)}
                  >
                    Назад
                  </button>
                </div>
                <div className="profile-actions">
                  <button 
                    className="button button-primary"
                    onClick={() => {
                      window.open('https://t.me/AcademyAvtokratiyaBot', '_blank');
                    }}
                  >
                    Открыть Telegram
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <>
              {passwordStep === 0 ? (
                // Основная информация профиля
                <>
                  <div className="profile-fields-grid">
                    {/* <div className="profile-field">
                      <label className="input-label">Фотография</label>
                      <div className="profile-photo-upload">
                        <div className="profile-photo-preview">
                          <img 
                            src={previewUrl} 
                            alt="Фото профиля" 
                            className="profile-photo-img"
                            onError={(e) => {
                              e.target.src = '/images/profile/default.jpg';
                            }}
                          />
                        </div>
                        <div className="profile-photo-controls">
                          <label htmlFor="profile-photo-input" className="button button-white">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                            </svg>
                            Загрузить
                          </label>
                          <input
                            id="profile-photo-input"
                            type="file"
                            accept="image/*"
                            onChange={handleFileChange}
                            className="visually-hidden"
                          />
                          {selectedFile && (
                            <div className="profile-photo-info">
                              <span>{selectedFile.name}</span>
                              <button 
                                className="button-remove"
                                onClick={() => {
                                  setSelectedFile(null);
                                  loadProfilePhoto(user?.id);
                                }}
                              >
                                ×
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div> */}

                    <div className="profile-field">
                      <label className="input-label">
                        Имя на сайте
                        <CustomTooltip 
                          text="Будет отображаться в рейтингах и обсуждениях под уроками"
                          position="top"
                          width="280px"
                          delay={200}
                        > <svg xmlns="http://www.w3.org/2000/svg" x="0px" y="0px" width="16" height="16" viewBox="0 0 24 24">
                              <path fill='#666666' d="M 12 2 C 6.4889971 2 2 6.4889971 2 12 C 2 17.511003 6.4889971 22 12 22 C 17.511003 22 22 17.511003 22 12 C 22 6.4889971 17.511003 2 12 2 z M 12 4 C 16.430123 4 20 7.5698774 20 12 C 20 16.430123 16.430123 20 12 20 C 7.5698774 20 4 16.430123 4 12 C 4 7.5698774 7.5698774 4 12 4 z M 11 7 L 11 9 L 13 9 L 13 7 L 11 7 z M 11 11 L 11 17 L 13 17 L 13 11 L 11 11 z"></path>
                          </svg>
                        </CustomTooltip>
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
                        {isLPR ?
                          'Роль' : 'Должность'
                        }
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
                        value={profileData.birthday.split('T')[0]}
                        className="form-input"
                        onChange={handleInputChange}
                        placeholder="Выберите дату рождения"
                        max={new Date().toISOString().split('T')[0]}
                        min="1950-01-01"
                        required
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
                    
                    {isLPR &&
                      (<div className="profile-field">
                        <label className="input-label">Пароль</label>
                        <button 
                          className="button button-white"
                          onClick={handleStartPasswordChange}
                        >
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z" fill="currentColor"/>
                          </svg>
                          Сменить пароль
                        </button>
                      </div>)
                    }

                    {isLPR &&
                      (<div className="profile-field full-field">
                        <label className="input-label">Telegram</label>
                        <div className="telegram-input-wrapper">
                          <span className="telegram-prefix">@</span>
                          <input
                            type="text"
                            name="tg"
                            value={profileData.tg}
                            className="form-input"
                            onChange={handleInputChange}
                            placeholder="Введите свой ник в Telegram"
                            readOnly={!isLPR}
                            required
                          />
                        </div>
                      </div>)
                    }
                  </div>

                  {message && (
                    <div style={{marginTop: "20px"}} className={`profile-message ${message.includes('успешно') ? 'success-message' : 'error-message'}`}>
                      {message}
                    </div>
                  )}

                  {/* Кнопки действий */}
                  <div className="profile-footer">
                    <div className="subscription-info">
                      Подписка активна {profileData.unsubscription_until}
                    </div>
                    <div className="profile-actions">                      
                      <button 
                        className="button button-primary"
                        onClick={handleSave}
                        disabled={saving}
                      >
                        {saving ? 'Сохранение...' : 'Сохранить'}
                      </button>
                    </div>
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
                        После нажатия «Получить код» вы получите 6-значный код в Telegram.
                        Введите этот код на следующем шаге для подтверждения.
                      </div>

                      {message && (
                        <div style={{marginTop: "20px"}} className={`password-message ${message.includes('успешно') ? 'success-message' : 'error-message'}`}>
                          {message}
                        </div>
                      )}

                      <div className='profile-footer'>
                        <div></div>
                        <div className="profile-actions">
                          <button 
                            className="button button-white"
                            onClick={cancelPasswordChange}
                            disabled={loading}
                          >
                            Отмена
                          </button>
                          <button 
                            className="button button-primary"
                            onClick={requestPasswordCode}
                            disabled={loading}
                          >
                            {loading ? 'Отправка...' : 'Получить код'}
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    // Шаг 2: Ввод кода подтверждения
                    <div className="password-step-2">
                      <div className="form-group">
                        <label className="input-label">Код из Telegram</label>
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
                        <div></div>
                        <div className="profile-actions">
                          <button 
                            className="button button-white"
                            onClick={() => {setPasswordStep(1); setMessage('')}}
                            disabled={loading}
                          >
                            Назад
                          </button>
                          <button 
                            className="button button-primary"
                            onClick={confirmPasswordChange}
                            disabled={loading}
                          >
                            {loading ? 'Подтверждение...' : 'Подтвердить'}
                          </button>
                        </div>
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