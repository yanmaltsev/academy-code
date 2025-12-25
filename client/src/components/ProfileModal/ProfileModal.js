import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './ProfileModal.css';

const ProfileModal = ({ isOpen, onClose, user, onLogout }) => {
  const navigate = useNavigate();
  const [profileData, setProfileData] = useState({
    name: '',
    surname: '',
    company_name: '',
    login: '',
    positions: [], // Массив должностей
    unsubscription_until: ''
  });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  // Проверяем является ли пользователь LPR
  const isLPR = user?.positions?.some(position => position?.name === 'lpr');

  useEffect(() => {
    if (isOpen && user) {
      loadUserProfile();
    }
  }, [isOpen, user]);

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
          positions: data.user.positions || [], // Сохраняем массив
          unsubscription_until: (data.user.unsubscription_until=='31.12.3000' ? ' навсегда' : 'до ' + data.user.unsubscription_until) || 'Не активна'
        });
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
    if (!isLPR) return;

    const { name, value } = e.target;
    setProfileData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSave = async () => {
    if (!isLPR) return;

    setSaving(true);
    setMessage('');

    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/user/profile', {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: profileData.name,
          surname: profileData.surname,
          company_name: profileData.company_name
        })
      });

      const data = await response.json();

      if (data.success) {
        setMessage('Профиль успешно обновлен');
        
        setTimeout(() => {
          onClose();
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

  // Выйти
  const handleLogout = () => {
    navigate('/');
    if (onLogout) {
      onLogout();
    }
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onMouseDown={onClose}>
      <div className="modal-content" onMouseDown={(e) => e.stopPropagation()}>
        
        <div className="modal-header">
          <h2 className="modal-title">Профиль</h2>
          <button className="close-button" onClick={onClose}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
        </div>

        <div className="profile-info">
          {loading ? (
            <div className="loading">Загрузка...</div>
          ) : (
            <>
              <div className="profile-fields-grid">
                <div className="profile-column">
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
                    />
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
                    />
                  </div>
                </div>

                <div className="profile-column">
                  <div className="profile-field">
                    <label className="input-label">Логин</label>
                    <input
                      type="text"
                      value={profileData.login}
                      className="form-input"
                      readOnly
                    />
                  </div>

                  <div className="profile-field">
                    <label className="input-label">
                      {user?.positions?.some(position => position?.name === 'lpr') ?
                        'Роль' : 'Должность'
                      }
                    </label>
                    
                    {/* Если одна должность - показываем в инпуте */}
                    {profileData.positions && profileData.positions.length === 1 ? (
                      <input
                        type="text"
                        value={profileData.positions[0].ru_name || ''}
                        className="form-input"
                        readOnly
                      />
                    ) : (
                      /* Если несколько должностей или нет */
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
                          />
                        )}
                      </div>
                    )}
                  </div>
                </div>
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
                      className="button button-white"
                      onClick={handleLogout}
                    >
                    Выйти
                    </button>
                    {isLPR && (
                      <button 
                        className="button button-primary"
                        onClick={handleSave}
                        disabled={saving}
                      >
                      {saving ? 'Сохранение...' : 'Сохранить'}
                      </button>
                    )}
                </div>
            </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProfileModal;