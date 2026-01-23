import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import AssignCourseModal from '../components/AssignCourseModal/AssignCourseModal';
import './CoursesPage.css';

const CoursesPage = () => {
  document.title = `Курсы | Академия Автократии`;
  const navigate = useNavigate();
  const [courses, setCourses] = useState([]);
  const [filteredCourses, setFilteredCourses] = useState([]);
  const [types_business, setTypesBusiness] = useState([]);
  const [positions, setPositions] = useState([]);
  const [selectedBusinessType, setSelectedBusinessType] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [userProgress, setUserProgress] = useState({});
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [user, setUser] = useState(null);
  const [searchTimeout, setSearchTimeout] = useState(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [selectedPositionIds, setSelectedPositionIds] = useState([]); // Новое состояние
  const dropdownRef = useRef(null);

  const isLPR = JSON.parse(localStorage.getItem('user'))?.positions?.some(position => position?.name === 'lpr');

  useEffect(() => {
    const userData = localStorage.getItem('user');
    const token = localStorage.getItem('token');
    if (!userData || !token){
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = "/";
      return;
    }
    if (token){
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        const expiryDate = new Date(payload.exp * 1000);
        const currentDate = new Date();
        
        if (currentDate > expiryDate) {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          window.location.href = "/";
          return;
        }
      } catch (error) {
        console.error('Ошибка проверки токена:', error);
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = "/";
        return;
      }
    }
    if (userData) {
      try {
        const parsedUser = JSON.parse(userData);
        setUser(parsedUser);
      } catch (error) {
        console.error('Ошибка парсинга пользователя:', error);
      }
    }
  }, []);

  const loadCourses = useCallback(async (search = '', selectedPositionIds = []) => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      if (!token) {
        window.location.href = "/";
        return;
      }
      
      // Новый URL без positionId
      const url = new URL(`/api/courses/position`);
      
      if (search.trim()) {
        url.searchParams.append('search', search);
      }
      
      // Добавляем выбранные должности в запрос
      if (selectedPositionIds.length > 0) {
        selectedPositionIds.forEach(positionId => {
          url.searchParams.append('positions', positionId);
        });
      }
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      if (data.success) {
        setCourses(data.courses);
        // При загрузке курсов также фильтруем их по типу бизнеса
        applyFilters(data.courses, selectedBusinessType);
        
        // Загружаем прогресс пользователя для отфильтрованных курсов
        await loadUserProgress(data.courses);
      } else {
        console.error('Ошибка загрузки курсов:', data.message);
      }
    } catch (error) {
      console.error('Ошибка загрузки курсов:', error);
    } finally {
      setLoading(false);
    }
  }, [selectedBusinessType]);

  const loadTypesBusiness = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/courses/types-business', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();
      
      if (data.success) {
        setTypesBusiness(data.business);
      } else {
        console.error('Ошибка загрузки типов бизнеса');
      }
    } catch (error) {
      console.error('Ошибка загрузки типов бизнеса:', error);
      console.error('Ошибка подключения к серверу');
    }
  };

  const loadPositions = async () => {
    try {
      const token = localStorage.getItem('token');
      let responseApi = '/api/user/positions';
      if (isLPR){
        responseApi = '/api/employees/positions';
      }
      const response = await fetch(responseApi, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();
      
      if (data.success) {
        // Фильтруем должности, исключая LPR (id=1)
        const filteredPositions = data.positions.filter(position => position.id !== 1);
        setPositions(filteredPositions);
      } else {
        console.error('Ошибка загрузки должностей');
      }
    } catch (error) {
      console.error('Ошибка загрузки должностей:', error);
      console.error('Ошибка подключения к серверу');
    }
  };

  useEffect(() => {
    loadCourses(searchQuery, selectedPositionIds);
    loadTypesBusiness();
    loadPositions(); 
  }, [searchQuery, selectedPositionIds]);

  // Функция для применения фильтров
  const applyFilters = (coursesToFilter, businessType = selectedBusinessType) => {
    let filtered = [...coursesToFilter];
    
    // Фильтр по типу бизнеса
    if (businessType) {
      filtered = filtered.filter(course => 
        course.types_business && course.types_business.some(type => 
          type.toLowerCase() === businessType.toLowerCase()
        )
      );
    }
    
    setFilteredCourses(filtered);
  };

  // Обработчик изменения типа бизнеса
  const handleBusinessTypeChange = (e) => {
    const value = e.target.value;
    setSelectedBusinessType(value);
    applyFilters(courses, value);
  };

  const loadUserProgress = async (courses) => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        window.location.href = "/";
        return;
      }
      
      const response = await fetch(`/api/user/progress`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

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

  // Обработчик изменения поискового запроса с debounce
  const handleSearchChange = (e) => {
    const value = e.target.value;
    setSearchQuery(value);
    
    // Очищаем предыдущий таймаут
    if (searchTimeout) {
      clearTimeout(searchTimeout);
    }
    
    // Устанавливаем новый таймаут для задержки запроса
    const timeout = setTimeout(() => {
      loadCourses(value, selectedPositionIds);
    }, 500); // Задержка 500ms
    
    setSearchTimeout(timeout);
  };

  // Очищаем таймаут при размонтировании
  useEffect(() => {
    return () => {
      if (searchTimeout) {
        clearTimeout(searchTimeout);
      }
    };
  }, [searchTimeout]);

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
  // const handleAssignAll = () => {
  //   setSelectedCourse(filteredCourses);
  //   setAssignModalOpen(true);
  // };

  // Закрыть модальное окно
  const handleCloseAssignModal = () => {
    setAssignModalOpen(false);
    setSelectedCourse(null);
  };

  const toggleDropdown = () => {
    setDropdownOpen(!dropdownOpen);
  };
  
  // Обработчик изменения чекбокса должности
  const handlePositionCheckboxChange = (positionId) => {
    setSelectedPositionIds(prev => {
      if (prev.includes(positionId)) {
        return prev.filter(id => id !== positionId);
      } else {
        return [...prev, positionId];
      }
    });
  };

  const handleClickOutside = useCallback((event) => {
    if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
      setDropdownOpen(false);
    }
  }, []);

  useEffect(() => {
    if (dropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    } else {
      document.removeEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [dropdownOpen, handleClickOutside]);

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
            <h1 className="h1">Курсы</h1>
          </div>
          <div className="header-right" style={{flexWrap: 'wrap'}}>
            <div className="search-container">
              <input
                type="text"
                placeholder="Поиск по курсам и урокам"
                value={searchQuery}
                onChange={handleSearchChange}
                className="form-input"
              />
            </div>

            {(types_business.length > 0 || positions.length > 0) && (
              <div className="filter-section">
                {types_business.length > 0 && (
                  <div className="business-type-filter">
                    <select
                      value={selectedBusinessType}
                      onChange={handleBusinessTypeChange}
                      className="form-select"
                    >
                      <option value="">Все типы бизнеса</option>
                      {types_business.map((type, index) => (
                        <option key={index} value={type.name}>
                          {type.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                
                {positions.length > 0 && (
                  <div className="positions-dropdown-filter" ref={dropdownRef}>
                    <div className="dropdown">
                      <button className="dropdown-toggle form-select" onClick={toggleDropdown}>
                        Должности
                      </button>
                      <div className={`dropdown-menu ${dropdownOpen ? 'show' : ''}`}>
                        {positions.map((position) => (
                          <div key={position.id} className="dropdown-item">
                            <label className="checkbox-label">
                              <input
                                type="checkbox"
                                className="checkbox-input"
                                checked={selectedPositionIds.includes(position.id)}
                                onChange={() => handlePositionCheckboxChange(position.id)}
                              />
                              <span className="checkbox-text">{position.ru_name}</span>
                            </label>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* {(isLPR) && (
              <button className="button button-primary" onClick={handleAssignAll}>
                Назначить все
              </button>
            )} */}
          </div>
        </div>

        <div>
          <div className="courses-grid">
            {filteredCourses.map((course) => {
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
                      <span className="lessons-count">
                        {course.lessons_count} {getLessonText(course.lessons_count)}
                      </span>
                      <span className="stats-separator"> · </span>
                      <span className="total-scores">
                        {progress.earnedScores}/{progress.totalScores} {getScoreText(progress.totalScores)}
                      </span>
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
                      <svg width="18" height="24" viewBox="0 0 15 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <polygon points="4,5 4,19 15,12" fill="none" strokeLinejoin="round"/>
                      </svg>
                      Открыть
                    </button>
                    {(isLPR) && (
                      <button 
                        className="button button-white"
                        onClick={(e) => handleAssignCourse(course, e)}
                      >
                        Назначить
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          
          {/* Сообщение если нет курсов */}
          {filteredCourses.length === 0 && !loading && (
            <div className="not-found">
              {searchQuery.trim() || selectedBusinessType || selectedPositionIds.length > 0
                ? `По вашему запросу ничего не найдено`
                : 'Курсы не найдены'}
            </div>
          )}
        </div>
      </div>
      {/* Модальное окно назначения курса */}
      {selectedCourse && (
        <AssignCourseModal
          isOpen={assignModalOpen}
          onClose={handleCloseAssignModal}
          courses={selectedCourse}
        />
      )}
    </div>
  );
};

export default CoursesPage;