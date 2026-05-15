import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Icon from '../../../UI/Icon/Icon';
import LectureContent from '../../../LectureContent/LectureContent';
import './LectureMenuModal.css';

const LectureMenuModal = ({ isOpen, onClose, lectureId, lectureName }) => {
  const handleClose = () => {
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onMouseDown={handleClose}>
      <div className="modal-content" onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">
            {lectureName || 'Содержание лекции'}
          </h2>
          <button 
            className="close-button" 
            onClick={handleClose}
          >
            <Icon width="30px" height="30px" url='/images/icons/close.svg'/>
          </button>
        </div>

        <div className="modal-body">
          {lectureId && (
            <LectureContent lessonId={lectureId}/>
          )}
        </div>
      </div>
    </div>
  );
};

export default LectureMenuModal;