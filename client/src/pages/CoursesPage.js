import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import AssignCourseModal from '../components/AssignCourseModal/AssignCourseModal';
import './CoursesPage.css';

const CoursesPage = () => {
  document.title = `Курсы | Академия Автократии`;
  const navigate = useNavigate();
  const { positionId } = useParams();
  const [courses, setCourses] = useState([]);
  const [positionName, setPositionName] = useState('');
  const [loading, setLoading] = useState(true);
  const [userProgress, setUserProgress] = useState({});
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [user, setUser] = useState(null);

  useEffect(() => {
    if (positionId) {
      loadCourses(positionId);
    }
  }, [positionId]);

  useEffect(() => {
    const userData = localStorage.getItem('user');
    const token = localStorage.getItem('token');
    if (!userData || !token){
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = "/";
    }
    if (token){
      const payload = JSON.parse(atob(token.split('.')[1]));
      const expiryDate = new Date(payload.exp * 1000);
      const currentDate = new Date();
      
      if (currentDate > expiryDate) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = "/";
      }
    }
    if (userData) {
      const parsedUser = JSON.parse(userData);
      setUser(parsedUser);
    }
  }, []);

  const loadCourses = async (id) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/courses/position/${id}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();
      
      if (data.success) {
        setCourses(data.courses);
        setPositionName(data.positionName);
        
        // Загружаем прогресс пользователя
        await loadUserProgress(data.courses);
      } else {
        console.error('Ошибка загрузки курсов:', data.message);
      }
    } catch (error) {
      console.error('Ошибка загрузки курсов:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadUserProgress = async (courses) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/user/progress`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();
      if (data.success) {
        // Создаем объект прогресса по курсам
        const progressByCourse = {};
        
        courses.forEach(course => {
          // Фильтруем прогресс по урокам этого курса
          const courseProgress = data.progress.filter(p => 
            course.lessons && course.lessons.some(lesson => lesson.id === p.id_lesson)
          );
          
          const totalScores = course.total_scores || 0;
          const earnedScores = courseProgress.reduce((sum, p) => sum + (p.score || 0), 0);
          const percentage = totalScores > 0 ? Math.round((earnedScores / totalScores) * 100) : 0;
          
          progressByCourse[course.id] = {
            earnedScores,
            totalScores,
            percentage,
            completedLessons: courseProgress.length,
            totalLessons: course.lessons_count || 0
          };
        });
        
        setUserProgress(progressByCourse);
      }
    } catch (error) {
      console.error('Ошибка загрузки прогресса:', error);
    }
  };

  // Возвращаемся на главную страницу
  const handleBack = () => {
    navigate(`/position-training`);
  };

  // Переходим на страницу курса
  const handleCourseClick = (courseId) => {
    navigate(`/course/${courseId}`);
  };

  // Назначить курс
  const handleAssignCourse = (course, e) => {
    e.stopPropagation();
    setSelectedCourse([course]);
    setAssignModalOpen(true);
  };

  // Назначить все курсы
  const handleAssignAll = () => {
    setSelectedCourse(courses);
    setAssignModalOpen(true);
  };

  // Закрыть модальное окно
  const handleCloseAssignModal = () => {
    setAssignModalOpen(false);
    setSelectedCourse(null);
  };

  const ProgressBar = ({ progress, height = 10 }) => {
    return (
      <div className="progress-bar-container" style={{ height: `${height}px` }}>
        <div 
          className="progress-bar-fill"
          style={{ width: `${progress}%` }}
        ></div>
      </div>
    );
  };

  // Функция для правильного склонения слова "урок"
  const getLessonText = (count) => {
    if (count % 10 === 1 && count % 100 !== 11) {
      return 'урок';
    } else if ([2, 3, 4].includes(count % 10) && ![12, 13, 14].includes(count % 100)) {
      return 'урока';
    } else {
      return 'уроков';
    }
  };

  // Функция для правильного склонения слова "балл"
  const getScoreText = (count) => {
    if (count % 10 === 1 && count % 100 !== 11) {
      return 'балл';
    } else if ([2, 3, 4].includes(count % 10) && ![12, 13, 14].includes(count % 100)) {
      return 'балла';
    } else {
      return 'баллов';
    }
  };

  return (
    <div className="page">
      <div className="container">
        <div className="header-page">
          <div className="header-left">
            <button className="button button-white" onClick={handleBack}>
              Назад
            </button>
            <h1 className="h1">{positionName}</h1>
          </div>
          <div className="header-left">
          {user?.positions?.some(position => position?.name === 'lpr') && (
            <button className="button button-primary" onClick={handleAssignAll}>
              Назначить все
            </button>)}
          </div>
        </div>

        {loading ? (
          <div className="loading">Загрузка курсов...</div>
        ) : (
          <div>
            <div className="courses-grid">
            {courses.map((course) => {
              const progress = userProgress[course.id] || {
                earnedScores: 0,
                totalScores: course.total_scores || 0,
                percentage: 0,
                completedLessons: 0,
                totalLessons: course.lessons_count || 0
              };

              return (
                <div 
                  key={course.id} 
                  className="card course-card"
                  onClick={() => handleCourseClick(course.id)}
                >
                  <div className="course-header">
                    <h2 className="h2" style={{marginBottom:'0px'}}>{course.name}</h2>
                    <div className="courses-stats">
                      <span className="lessons-count">{course.lessons_count} {getLessonText(course.lessons_count)}</span>
                      <span className="stats-separator"> · </span>

                      <span className="total-scores">{progress.earnedScores}/{progress.totalScores} {getScoreText(progress.totalScores)}</span>
                    </div>
                    <div className='course-description'>
                      <span>{course.description || "Описание отсутствует"}</span>
                    </div>
                  </div>
                    
                  <div className="course-progress-section">
                    <div className="progress-header">
                      <p className="progress-label">Прогресс: {progress.percentage}%</p>
                    </div>
                    <ProgressBar progress={progress.percentage} />
                  </div>

                  <div className="courses-actions">
                    <button className="open-button">
                      <svg width="18" height="24" viewBox="0 0 15 24" fill="none" stroke="currentColor" stroke-width="1.5">
                        <polygon points="4,5 4,19 15,12" fill="none" stroke-linejoin="round"/>
                      </svg>
                      Открыть
                    </button>
                    {user?.positions?.some(position => position?.name === 'lpr') && (
                      <button 
                        className="button button-white"
                        onClick={(e) => handleAssignCourse(course, e)}
                      >
                      Назначить
                    </button>)}
                  </div>
                </div>
              );
            })}
            </div>
            
            {/* Сообщение если нет курсов */}
            {courses.length === 0 && !loading && (
              <div className="not-found">
                Нет курсов для этой должности
              </div>
            )}
          </div>
        )}
      </div>
    {/* Модальное окно назначения курса */}
    {selectedCourse && (
      <AssignCourseModal
        isOpen={assignModalOpen}
        onClose={handleCloseAssignModal}
        courses={selectedCourse}
        positionId={positionId}
      />
    )}
    </div>
  );
};

export default CoursesPage;