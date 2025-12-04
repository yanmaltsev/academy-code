import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Layout from '../components/common/Layout/Layout';
import AssignCourseModal from '../components/AssignCourseModal/AssignCourseModal';
import './CoursesPage.css';

const CoursesPage = () => {
  const navigate = useNavigate();
  const { positionId } = useParams();
  const [courses, setCourses] = useState([]);
  const [positionName, setPositionName] = useState('');
  const [loading, setLoading] = useState(true);
  const [userProgress, setUserProgress] = useState({});
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [assignAllMode, setAssignAllMode] = useState(false);
  const [user, setUser] = useState(null);

  useEffect(() => {
    if (positionId) {
      loadCourses(positionId);
    }
  }, [positionId]);

  useEffect(() => {
      const userData = localStorage.getItem('user');
      if (userData) {
        const parsedUser = JSON.parse(userData);
        setUser(parsedUser);
      }
    }, []);

  const loadCourses = async (id) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:5000/api/courses/position/${id}`, {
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
      const response = await fetch(`http://localhost:5000/api/user/progress`, {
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

  const handleBack = () => {
    navigate(`/`);
  };

  const handleCourseClick = (courseId) => {
    navigate(`/course/${courseId}`);
  };

  const handleAssignCourse = (course, e) => {
    e.stopPropagation();
    setSelectedCourse([course]); // Теперь передаем массив с одним курсом
    setAssignAllMode(false);
    setAssignModalOpen(true);
  };

  const handleAssignAll = () => {
    setSelectedCourse(courses); // Передаем все курсы
    setAssignAllMode(true);
    setAssignModalOpen(true);
  };

  const handleCloseAssignModal = () => {
    setAssignModalOpen(false);
    setSelectedCourse(null);
    setAssignAllMode(false);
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

  return (
    <Layout>
      <div className="page">
        <div className="container">
          
          {/* Шапка страницы */}
          <div className="header-page">
            <div className="header-left">
            {user?.type === 'lpr' && (
              <button className="button button-white" onClick={handleBack}>
                Назад
              </button>)}
              <h1 className="h1">{positionName}</h1>
            </div>
            <div className="header-left">
            {user?.type === 'lpr' && courses.length != 0 && (
              <button className="button button-primary" onClick={handleAssignAll}>
                Назначить все
              </button>)}
            </div>
          </div>

          {/* Сетка курсов */}
          {loading ? (
            <div className="loading-courses">Загрузка курсов...</div>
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
                        <h3 className="h3" style={{marginBottom:'0px'}}>{course.name}</h3>
                        <div className="courses-stats">
                            <span className="lessons-count">{course.lessons_count} {getLessonText(course.lessons_count)}</span>
                            <span className="stats-separator"> · </span>

                            <span className="total-scores">{progress.earnedScores}/{progress.totalScores} {getScoreText(progress.totalScores)}</span>
                        </div>
                        </div>
                        
                        {/* Прогресс-бар */}
                        <div className="course-progress-section">
                        <div className="progress-header">
                                <p className="progress-label">Прогресс: {progress.percentage}%</p>
                            </div>
                        <ProgressBar progress={progress.percentage} />
                        </div>

                        {/* Кнопки действий */}
                        <div className="courses-actions">
                        <button className="open-button">
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <polygon points="8,5 8,19 17,12" fill="none" stroke-linejoin="round"/>
                                </svg>
                            Открыть
                            </button>
                        {user?.type === 'lpr' &&
                        (<button 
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
      </div>

      {/* Модальное окно назначения курса */}
      {selectedCourse && (
        <AssignCourseModal
          isOpen={assignModalOpen}
          onClose={handleCloseAssignModal}
          courses={selectedCourse} // Теперь передаем массив курсов
          positionId={positionId}
        />
      )}
    </Layout>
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

export default CoursesPage;