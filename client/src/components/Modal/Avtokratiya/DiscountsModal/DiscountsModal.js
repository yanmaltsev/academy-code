import React, { useState } from 'react';
import './DiscountsModal.css';
import Icon from '../../../UI/Icon/Icon';

const DiscountsModal = ({ isOpen, onClose }) => {
  const handleClose = () => {
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onMouseDown={handleClose}>
      <div className="modal-content" onMouseDown={(e) => e.stopPropagation()}>
        
        <div className="modal-header">
          <h2 className="modal-title">Скидки на VIN-каталоги</h2>
          <button 
            className="close-button" 
            onClick={handleClose}
          >
            <Icon width="30px" height="30px" url='/images/icons/close.svg'/>
          </button>
        </div>

        <div className='modal-body'>
            <div className='discounts-catalog-info'>
                <span>
                    Всем участникам Автократии доступен проверенный сервис дилерских каталогов, чтобы подбирать запчасти быстрее и точнее — без лишних переключений и догадок.
                </span>

                <ul>
                    Что внутри:
                    <li>каталоги для подбора</li>
                    <li>ИИ-подбор</li>
                    <li>VIN-скан</li>
                    <li>поддержка новых китайских авто</li>
                </ul>

                <span>
                    <b>Главное:</b> для участников «Автократии» действует выгодная цена.
                </span>

                <span>
                    Для получения доступа, напишите менеджеру <a href='https://t.me/Ilyaepc' target='_blank'>@Ilyaepc</a> сообщение в Телеграмме: <i>Я действующий участник Автократии. Хочу получить демо-доступ</i>
                </span>
            </div>
        </div>
      </div>
    </div>
  );
};

export default DiscountsModal;