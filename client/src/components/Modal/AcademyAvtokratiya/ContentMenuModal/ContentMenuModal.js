import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Icon from '../../../UI/Icon/Icon';
import CourseContent from '../../../CourseContent/CourseContent';
import './ContentMenuModal.css';

const ContentMenuModal = ({ isOpen, onClose, courseId, lessonId, courseName }) => {
  const handleClose = () => {
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onMouseDown={handleClose}>
      <div className="modal-content" onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">
            {courseName || 'Содержание курса'}
          </h2>
          <button 
            className="close-button" 
            onClick={handleClose}
          >
            <Icon width="30px" height="30px" url='/images/icons/close.svg'/>
          </button>
        </div>

        <div className="modal-body">
          {courseId && (
            <CourseContent 
              courseId={courseId} 
              lessonId={lessonId} 
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default ContentMenuModal;