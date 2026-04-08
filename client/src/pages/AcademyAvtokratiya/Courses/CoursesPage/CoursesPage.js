import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import AssignCourseModal from '../../../../components/Modal/AcademyAvtokratiya/AssignCourseModal/AssignCourseModal';
import Icon from '../../../../components/UI/Icon/Icon';
import { API_BASE_URL } from '../../../../api/api';
import ProgressBar from '../../../../components/UI/ProgressBar/ProgressBar';
import BackNavigation from '../../../../components/UI/BackNavigation/BackNavigation';
import './CoursesPage.css';
import Metric from '../../../../components/UI/Metric/Metric';

const CoursesPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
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
  const [selectedPositionIds, setSelectedPositionIds] = useState([]);
  const [favoriteCourses, setFavoriteCourses] = useState([]);
  const [loadingFavorites, setLoadingFavorites] = useState(false);
  const [showOnlyFavorites, setShowOnlyFavorites] = useState(false);
  const [viewMode, setViewMode] = useState('grid');
  const dropdownRef = useRef(null);

  const isLPR = JSON.parse(localStorage.getItem('user'))?.positions?.some(position => position?.name === 'lpr');
  const imageBaseUrl = 'https://academy-avtokratiya.storage.yandexcloud.net';
  const isAvtokratiyaPage = location.pathname.includes('/avtokratiya');
  if (isAvtokratiyaPage)
    document.title = `Курсы | Автократия`;
  else
    document.title = `Курсы | Академия Автократии`;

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

  const loadFavoriteCourses = useCallback(async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;

      const response = await fetch(`${API_BASE_URL}/user/favorites`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setFavoriteCourses(data.favoriteCourses);
        }
      }
    } catch (error) {
      console.error('Ошибка загрузки избранных курсов:', error);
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

      loadFavoriteCourses();
      
      const url = new URL(`${API_BASE_URL}/courses/position`, window.location.origin);
      
      if (search.trim()) {
        url.searchParams.append('search', search);
      }
      
      if (selectedPositionIds.length > 0) {
        selectedPositionIds.forEach(positionId => {
          url.searchParams.append('positions', positionId);
        });
      }
      
      if (isAvtokratiyaPage)
        url.searchParams.append('positionFilter', "lpr");
      else
        url.searchParams.append('positionFilter', "other");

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
        applyAllFilters(data.courses);
        
        await loadUserProgress(data.courses);
      } else {
        console.error('Ошибка загрузки курсов:', data.message);
      }
    } catch (error) {
      console.error('Ошибка загрузки курсов:', error);
    } finally {
      setLoading(false);
    }
  }, [isAvtokratiyaPage, selectedBusinessType, showOnlyFavorites, favoriteCourses]);


 const loadTypesBusiness = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/courses/types-business`, {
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
      let responseApi = `${API_BASE_URL}/user/positions`;
      if (isLPR){
        responseApi = `${API_BASE_URL}/employees/positions`;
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


  const loadUserProgress = async (courses) => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        window.location.href = "/";
        return;
      }
      
      const response = await fetch(`${API_BASE_URL}/user/progress`, {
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
  

  const applyAllFilters = useCallback((coursesToFilter = courses) => {
    let filtered = [...coursesToFilter];
    
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(course => 
        course.name?.toLowerCase().includes(query) ||
        course.description?.toLowerCase().includes(query) ||
        course.lessons?.some(lesson => 
          lesson.name?.toLowerCase().includes(query) ||
          lesson.description?.toLowerCase().includes(query)
        )
      );
    }
    
    // Фильтр по типу бизнеса
    if (selectedBusinessType) {
      filtered = filtered.filter(course => 
        course.types_business && course.types_business.some(type => 
          type.toLowerCase() === selectedBusinessType.toLowerCase()
        )
      );
    }
    
    // Фильтр по избранным курсам
    if (showOnlyFavorites) {
      filtered = filtered.filter(course => favoriteCourses.includes(course.id));
    }
    
    setFilteredCourses(filtered);
  }, [searchQuery, selectedBusinessType, showOnlyFavorites, favoriteCourses, courses]);


  useEffect(() => {
    loadCourses(searchQuery, selectedPositionIds);
    loadTypesBusiness();
    loadPositions(); 
  }, [searchQuery, selectedPositionIds]);

  useEffect(() => {
    setSearchQuery('');
    setSelectedPositionIds([]);
    setSelectedBusinessType('');
    setShowOnlyFavorites(false);
    setCourses([]);
    setFilteredCourses([]);
    
    loadCourses(searchQuery, selectedPositionIds);
  }, [isAvtokratiyaPage]);

  // Обработчик изменения поискового запроса с debounce
  const handleSearchChange = (e) => {
    const value = e.target.value;
    setSearchQuery(value);
    
    if (searchTimeout) {
      clearTimeout(searchTimeout);
    }
    
    const timeout = setTimeout(() => {
      loadCourses(value, selectedPositionIds);
    }, 500);
    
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

  useEffect(() => {
    applyAllFilters();
  }, [searchQuery, selectedBusinessType, showOnlyFavorites, favoriteCourses, courses]);

  // Переходим на страницу курса
  const handleCourseClick = (courseId) => {
    if (isAvtokratiyaPage)
      navigate(`/avtokratiya/course/${courseId}`);
    else
      navigate(`/course/${courseId}`);
  };

  // Назначить курс
  const handleAssignCourse = (course, e) => {
    e.stopPropagation();
    setSelectedCourse([course]);
    setAssignModalOpen(true);
  };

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
    const newSelectedPositionIds = selectedPositionIds.includes(positionId) 
      ? selectedPositionIds.filter(id => id !== positionId)
      : [...selectedPositionIds, positionId];
    
    setSelectedPositionIds(newSelectedPositionIds);
    loadCourses(searchQuery, newSelectedPositionIds);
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

  // Добавить/удалить курс из избранного
  const toggleFavorite = useCallback(async (courseId, e) => {
    e.stopPropagation(); // Предотвращаем клик по карточке курса
    
    try {
      setLoadingFavorites(true);
      const token = localStorage.getItem('token');
      const isFavorite = favoriteCourses.includes(courseId);

      const response = await fetch(`${API_BASE_URL}/user/favorites/${courseId}`, {
        method: isFavorite ? 'DELETE' : 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          // Обновляем список избранных курсов
          if (isFavorite) {
            setFavoriteCourses(prev => prev.filter(id => id !== courseId));
          } else {
            setFavoriteCourses(prev => [...prev, courseId]);
          }
        }
      }
    } catch (error) {
      console.error('Ошибка обновления избранного:', error);
    } finally {
      setLoadingFavorites(false);
    }
  }, [favoriteCourses]);

  const handleBack = () => {
    navigate('/avtokratiya');
  };

  const FavoriteHeart = ({ courseId }) => {
    const isFavorite = favoriteCourses.includes(courseId);
    
    return (
      <button 
        className={`favorite-heart ${isFavorite ? 'active' : ''}`}
        onClick={(e) => toggleFavorite(courseId, e)}
        disabled={loadingFavorites}
        aria-label={isFavorite ? 'Удалить из избранного' : 'Добавить в избранное'}
      >
        <img 
          src={`/images/icons/favorite${isFavorite ? '_active' : ''}.svg`}
          alt={isFavorite ? 'В избранном' : 'Добавить в избранное'}
          width="36"
          height="36"
          className="favorite-icon"
        />
      </button>
    );
  };

  return (
    <div className="page">
      <div className="container">
        {isAvtokratiyaPage &&
          <BackNavigation 
            text="Назад"
            onClick={handleBack}
          />
        }
        <div className="header-page">
          <div className='header-top'>
            <div className="header-left">
              {isAvtokratiyaPage ? <Icon url='/images/icons/avtokratiya_sections/courses.svg' width="48px" height="48px"/> : <Icon url='/images/icons/book.svg' width="48px" height="48px"/>}
              <h1 className="h1">
                {(user?.positions.length > 1 || user?.positions[0].name === 'lpr')
                ? "Курсы" :
                user?.positions[0].ru_name
                }
              </h1>
            </div>
          </div>
          <div className="header-bottom">
            <div className="header-actions">
              <div className="filter-section">
                <div className='filter-seacrh-favorite'>
                  <div className="search-input-wrapper">
                    <span className="search-prefix"><Icon url='/images/icons/search.svg' width="20px" height="20px"/></span>
                    <input
                      type="text"
                      placeholder="Поиск..."
                      value={searchQuery}
                      onChange={handleSearchChange}
                      className="form-input"
                    />
                  </div>

                  {favoriteCourses.length > 0 && (
                    <div className="favorite-filter">
                      <button 
                        className={`favorite-toggle-btn ${showOnlyFavorites ? 'active' : ''}`}
                        onClick={() => setShowOnlyFavorites(!showOnlyFavorites)}
                      >
                        <img 
                          src="/images/icons/heart_gray.svg" 
                          alt="Избранное"
                          className="heart-icon"
                          width="20" 
                          height="20"
                        />
                        <span>Избранные</span>
                      </button>
                    </div>
                  )}
                </div>

                {(positions.length > 0 && (user?.positions.length > 1 || user?.positions[0].name === 'lpr')) && !isAvtokratiyaPage &&
                (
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
            </div>

            <div className="view-toggle">
              <button 
                className={`view-toggle-btn ${viewMode === 'grid' ? 'active' : ''}`}
                onClick={() => setViewMode('grid')}
              >
                <img 
                  src={`/images/icons/tile${viewMode === 'grid' ? '_active' : ''}.svg`}
                  alt="Плитка"
                  width="48"
                  height="48"
                />
              </button>
              <button 
                className={`view-toggle-btn ${viewMode === 'list' ? 'active' : ''}`}
                onClick={() => setViewMode('list')}
              >
                <img 
                  src={`/images/icons/row${viewMode === 'list' ? '_active' : ''}.svg`}
                  alt="Список"
                  width="48"
                  height="48"
                />
              </button>
            </div>
          </div>
        </div>

        {types_business.length > 0 && (
        <div className="business-types-section">
          <button 
            className={`business-type-btn ${selectedBusinessType === '' ? 'active' : ''}`}
            onClick={() => {
              setSelectedBusinessType('');
              applyAllFilters();
            }}
          >
            Все
          </button>
          
          {types_business.map((type, index) => (
            <button
              key={index}
              className={`business-type-btn ${selectedBusinessType === type.name ? 'active' : ''}`}
              onClick={() => {
                setSelectedBusinessType(type.name);
                applyAllFilters();
              }}
            >
              {type.name}
            </button>
          ))}
        </div>
      )}

        <div>
            <div className={`courses-grid ${viewMode}`}>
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
                    className="card"
                    onClick={() => handleCourseClick(course.id)}
                  >
                    <div className="course-image-container">
                      <div className="course-type">{course.business_type}</div>
                      <img 
                        src={`${imageBaseUrl}/courses/${course.id}.png`}
                        alt={course.name}
                        className="course-image"
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src = `${imageBaseUrl}/courses/default.png`;
                        }}
                      />
                      <div className="course-favorite">
                        <FavoriteHeart courseId={course.id} />
                      </div>
                    </div>
                    <div className="course-header">
                      <div className='course-info'>
                        <Metric 
                          value={Math.round(course.total_hours * 10) / 10} 
                          unit="hour" 
                          iconUrl='/images/icons/time_video.svg'
                        />
                        <Metric 
                          value={parseInt(course.lessons_count)} 
                          unit="lesson" 
                          iconUrl='/images/icons/video.svg'
                        />
                        <Metric 
                          value={parseInt(course.year)} 
                          unit="year" 
                          iconUrl='/images/icons/calendar_gray.svg'
                        />
                      </div>
                      <div className="course-title-row">{course.name}</div>
                      <div className='course-description'>{course.description || "Описание отсутствует"}</div>

                      <ProgressBar 
                        progress={(progress.totalScores && progress.earnedScores) ? Math.round((progress.earnedScores / progress.totalScores * 100), 0) : 0}
                        earned_scores = {progress.earnedScores ? progress.earnedScores : 0}
                        total_scores = {progress.totalScores ? progress.totalScores : 0}
                      />
                    </div>

                    <div className="courses-actions">
                      <button className="button button-normal button-primary-gradient">
                        <Icon url='/images/icons/play_white.svg' width="14" height="15"/>
                        Открыть
                      </button>
                      {(isLPR) && !isAvtokratiyaPage && (
                        <button 
                          className="button button-normal button-white"
                          onClick={(e) => handleAssignCourse(course, e)}
                        >
                          <Icon url='/images/icons/add_employee_yellow.svg' width="16" height="16"/>
                          Назначить
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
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