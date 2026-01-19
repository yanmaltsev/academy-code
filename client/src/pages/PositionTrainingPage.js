import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './PositionTrainingPage.css';

const PositionTrainingPage = () => {
  document.title = `Академия Автократии`;
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (userData) {
      const token = localStorage.getItem('token');
      if (!token){
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = "/";
      }
      else {
        const payload = JSON.parse(atob(token.split('.')[1]));
        const expiryDate = new Date(payload.exp * 1000);
        const currentDate = new Date();
        
        if (currentDate > expiryDate) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = "/";
        }
      }
      loadCourses();
    } else {
      setLoading(false);
    }
  }, []);

  // Загрузка курсов
  const loadCourses = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/courses', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();
      
      if (data.success) {
        setCourses(data.courses);
      } else {
        console.error('Ошибка загрузки курсов:', data.message);
      }
    } catch (error) {
      console.error('Ошибка загрузки курсов:', error);
    } finally {
      setLoading(false);
    }
  };

  // Переход на страницу с курсами
  const handleCourseTypeClick = (positionId) => {
    navigate(`/courses/${positionId}`);
  };

  return (
    <div className="page">
      <div className="container">
        <div className="header-page">
          <div className='header-left'><h1 className="h1">Обучение по должностям</h1></div>
        </div>

        {/* Блоки с курсами */}
        {loading ? (
          <div className="loading">Загрузка курсов...</div>
        ) : (
          <div className="courses-types-grid">
            {courses.map((courseType) => (
              <div key={courseType.id} className="card" onClick={() => handleCourseTypeClick(courseType.id)}>
                <h2 className="h2">{courseType.ru_name}</h2>
                <p className="course-type-description">
                  {courseType.description_courses || 'Описание отсутствует'}
                </p>
                <div className="course-count">
                  Курсов: {courseType.courses_count}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default PositionTrainingPage;