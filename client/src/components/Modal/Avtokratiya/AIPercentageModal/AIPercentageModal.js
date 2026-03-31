import React, { useState } from 'react';
import './AIPercentageModal.css';
import Icon from '../../../UI/Icon/Icon';

const AIPercentageModal = ({ isOpen, onClose }) => {
  const handleClose = () => {
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onMouseDown={handleClose}>
      <div className="modal-content" onMouseDown={(e) => e.stopPropagation()}>
        
        <div className="modal-header">
          <h2 className="modal-title">Доступ до ИИ-проценки</h2>
          <button 
            className="close-button" 
            onClick={handleClose}
          >
            <Icon width="30px" height="30px" url='/images/icons/close.svg'/>
          </button>
        </div>

        <div className='modal-body'>
            <div className='ai-percentage-info'>
                <span>
                    Внутри клуба есть еще один сильный бонус — доступ к сервису ИИ-проценки, который ускоряет поиск и заказ запчастей и разгружает менеджеров.
                </span>

                <ul>
                    Что дает сервис:
                    <li>быстрый подбор и проценка по запросу</li>
                    <li>ассистент по подбору для сложных случаев</li>
                    <li>автоматическая закупка запчастей у поставщиков</li>
                    <li>кэшбек за заказы</li>
                </ul>

                <span>
                    <b>Для участников клуба: скидка 15%</b> по промокоду <b>«АВТОКРАТИЯ».</b>
                </span>

                <ol>
                    Как получить доступ:
                    <li>Перейдите на <a href='https://tadam.ai/' target='_blank'>сайт</a></li>
                    <li>Свяжитесь с менеджером</li>
                    <li>Назовите промокод «АВТОКРАТИЯ»</li>
                    <li>Получите -15% на выбранный тариф</li>
                </ol>

                <span>Начните ускорять процессы в вашем бизнесе уже сегодня!</span>
            </div>
        </div>
      </div>
    </div>
  );
};

export default AIPercentageModal;