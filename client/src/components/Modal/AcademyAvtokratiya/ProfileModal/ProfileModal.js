import React, { useState, useEffect, useRef } from 'react';
import './ProfileModal.css';
import Icon from '../../../UI/Icon/Icon';
import { API_BASE_URL } from '../../../../api/api';

const ProfileModal = ({ isOpen, onClose, user, onLogout }) => {
  const [profileData, setProfileData] = useState({
    id: '',
    unlimited: '',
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
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarVersion, setAvatarVersion] = useState(Date.now());

  // Проверяем является ли пользователь LPR или экспертом
  const isLPR = user?.positions?.some(position => position?.name === 'lpr' || position?.name === 'expert');
  const imageBaseUrl = 'https://academy-avtokratiya.storage.yandexcloud.net';

  useEffect(() => {
    if (isOpen && user) {
      loadUserProfile();
      setMessage('');
    }
  }, [isOpen, user]);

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
        setProfileData({
          id: data.user.id,
          unlimited: data.user.unlimited,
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
      } else {
        setMessage('Ошибка загрузки профиля');
      }
    } catch (error) {
      console.error('Ошибка загрузки профиля:', error);
      setMessage('Ошибка подключения к серверу');
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setProfileData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage('');

    try {
      const token = localStorage.getItem('token');
      
      const updateData = {
        name: profileData.name,
        surname: profileData.surname,
        nickname: profileData.nickname,
        birthday: profileData.birthday,
        company_name: profileData.company_name
      };

      const response = await fetch(`${API_BASE_URL}/user/profile`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(updateData)
      });

      const data = await response.json();

      if (data.success) {
        setMessage('Профиль успешно обновлен');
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

  const handleAvatarUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setMessage('Можно загружать только изображения');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setMessage('Размер файла не должен превышать 5 МБ');
      return;
    }

    setUploadingAvatar(true);
    setMessage('');

    const formData = new FormData();
    formData.append('avatar', file);

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/user/avatar`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      const data = await response.json();

      if (data.success) {
        setMessage('Аватар успешно обновлен');
        // Обновляем версию аватара, чтобы перезагрузить изображение
        setAvatarVersion(Date.now());
        // Очищаем input, чтобы можно было загрузить тот же файл снова
        e.target.value = '';
      } else {
        setMessage(data.message || 'Ошибка загрузки аватара');
      }
    } catch (error) {
      console.error('Ошибка загрузки аватара:', error);
      setMessage('Ошибка подключения к серверу');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleClose = () => {
    setMessage('');
    onClose();
  };

  const handleResetPassword = async () => {
    const isValidEmail = (email) => {
      const emailRegex = /^[^\s@]+@([^\s@]+\.)+[^\s@]+$/;
      return emailRegex.test(email);
    };

    if (!isValidEmail(profileData.login)) {
      setMessage('Поменяйте логин на почту через тех.поддержку');
      return;
    }

    setResetLoading(true);
    setMessage('');

    try {
        const response = await fetch(`${API_BASE_URL}/auth/forgot-password`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email: profileData.login })
        });

        const data = await response.json();

        if (data.success) {
            setMessage('Письмо для сброса пароля успешно отправлено на почту');
        } else {
            setMessage(data.message || 'Ошибка отправки письма');
        }
    } catch (error) {
        console.error('Ошибка сброса пароля:', error);
        setMessage('Ошибка подключения к серверу');
    } finally {
        setResetLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onMouseDown={handleClose}>
      <div className="modal-content" onMouseDown={(e) => e.stopPropagation()}>
        
        <div className="modal-header">
          <h2 className="modal-title">Профиль</h2>
          <button className="close-button" onClick={handleClose}>
            <Icon width="30px" height="30px" url='/images/icons/close.svg'/>
          </button>
        </div>

        <div className="modal-body">

          <div className="profile-fields-grid">
            <div className='username-field'>
              <div 
                className="avatar-container"
                onClick={() => document.getElementById('avatar-input').click()}
              >
                <img 
                  className="avatar-image"
                  src={`${imageBaseUrl}/users/${profileData.id}.png?v=${avatarVersion}`}
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = `${imageBaseUrl}/users/profile_default.svg`;
                  }}
                />
                <div className="avatar-overlay">
                  <img 
                    className="upload-icon" 
                    src='/images/icons/upload_photo.svg' 
                    alt="Загрузить фото"
                  />
                </div>
                {uploadingAvatar && (
                  <div className="avatar-loading">
                    Загрузка...
                  </div>
                )}
              </div>
              <input
                type="file"
                id="avatar-input"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={handleAvatarUpload}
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
                maxLength={20}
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
                maxLength={30}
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
                maxLength={30}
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
                  className="button button-normal button-white"
                  onClick={handleResetPassword}
                  disabled={resetLoading}
                >
                  {resetLoading ? 'Отправка...' : 'Сменить пароль'}
                </button>
              </div>
            )}

            {(isLPR && !profileData.unlimited) && (
              <>
                <div className="profile-field">
                  <label className="input-label">Телеграм</label>
                  <div className="telegram-input-wrapper">
                    <span className="telegram-prefix">@</span>
                    <input
                      type="text"
                      name="tg"
                      value={profileData.tg}
                      className="form-input"
                      placeholder="Свяжите аккаунт в Телеграм"
                      readOnly
                      required
                    />
                  </div>
                </div>

                <div className="profile-field">
                  <label className="input-label">Связать аккаунт в Телеграм?</label>
                  {
                    (profileData.tg !== null && profileData.tg !== undefined && profileData.tg !== '') ? 
                      <div style={{color: "#04903E",height: "-webkit-fill-available",display: "flex",alignItems: "center"}}>✓ Синхронизировано</div>
                      :
                      <button
                        style={{width: "100%", display: "block"}}
                        className="button button-normal button-white"
                        onClick={() => {window.open(`https://t.me/avtokratiya_club_bot?start=sync_platform_${profileData.id}`, '_blank')}}
                      >
                        Связать Телеграм
                      </button>
                  }
                </div>
              </>
            )}
          </div>

          {message && (
            <div style={{marginTop: "20px"}} className={`profile-message ${message.includes('успешно') ? 'success-message' : 'error-message'}`}>
              {message}
            </div>
          )}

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
        </div>
      </div>
    </div>
  );
};

export default ProfileModal;