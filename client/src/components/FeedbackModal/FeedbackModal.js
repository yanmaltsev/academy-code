import React, { useState } from 'react';
import './FeedbackModal.css';

const FeedbackModal = ({ isOpen, onClose, userId }) => {
  const [feedbackType, setFeedbackType] = useState(1); // 1 для обратной связи, 2 для тем курсов
  const [feedback, setFeedback] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const handleSubmit = async () => {
    const trimmedFeedback = feedback.trim();
    
    if (!trimmedFeedback) {
      setMessage('Пожалуйста, введите текст');
      return;
    }

    setLoading(true);
    setMessage('');

    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/platform/feedback', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          userId,
          feedback: trimmedFeedback,
          type: feedbackType // Отправляем 1 или 2
        })
      });

      const data = await response.json();

      if (data.success) {
        const successMessage = feedbackType === 1 
          ? 'Спасибо! Ваше мнение очень важно для нас. Мы читаем все отзывы и работаем над улучшением платформы!'
          : 'Спасибо! Ваши идеи очень ценны для нас. Мы учтем их при планировании будущих материалов!';
        
        setMessage(successMessage);
        setFeedback('');
      } else {
        setMessage(data.message || 'Ошибка отправки');
      }
    } catch (error) {
      console.error('Ошибка отправки:', error);
      setMessage('Ошибка подключения к серверу');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setFeedback('');
    setMessage('');
    onClose();
  };

  const getPlaceholderText = () => {
    if (feedbackType === 1) {
      return 'Что вам нравится? Что можно улучшить?';
    } else {
      return 'Какие темы хотели бы изучить? Какие вопросы для вас наиболее актуальны?';
    }
  };

  const getLabelText = () => {
    if (feedbackType === 1) {
      return 'Поделитесь вашими впечатлениями о портале';
    } else {
      return 'Поделитесь вашими идеями для будущих обучающих материалов';
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onMouseDown={handleClose}>
      <div className="modal-content" onMouseDown={(e) => e.stopPropagation()}>
        
        <div className="modal-header">
          <h2 className="modal-title">Обратная связь</h2>
          <button className="close-button" onClick={handleClose}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
        </div>

        <div className="type-toggle">
          <button 
            type="button"
            className={`toggle-option ${feedbackType === 1 ? 'active' : ''}`}
            onClick={() => {
              setFeedbackType(1);
              setFeedback('');
              setMessage('');
            }}
          >
            Обратная связь
          </button>
          <button 
            type="button"
            className={`toggle-option ${feedbackType === 2 ? 'active' : ''}`}
            onClick={() => {
              setFeedbackType(2);
              setFeedback('');
              setMessage('');
            }}
          >
            Темы курсов
          </button>
        </div>

        <div className="feedback-content">
          <div className="form-group">
            <label className="input-label">
              {getLabelText()}
            </label>
            <textarea
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              className="form-textarea feedback-textarea"
              placeholder={getPlaceholderText()}
              rows={8}
              maxLength={2000}
              disabled={loading}
            />
            <div className="textarea-counter">
              {feedback.length}/2000 символов
            </div>
          </div>

          {message && (
            <div style={{marginBottom:"20px"}} className={`${message.includes('Спасибо') ? 'success-message' : 'error-message'}`}>
              {message}
            </div>
          )}

          <div className="feedback-footer">            
            <div className="feedback-actions">
              <button 
                className="button button-white"
                onClick={handleClose}
                disabled={loading}
              >
                Отмена
              </button>
              <button 
                className="button button-primary"
                onClick={handleSubmit}
                disabled={loading || !feedback.trim()}
              >
                {loading ? 'Отправка...' : 'Отправить'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FeedbackModal;