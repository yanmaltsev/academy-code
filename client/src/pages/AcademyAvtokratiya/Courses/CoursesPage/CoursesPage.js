import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import AssignCourseModal from '../../../../components/Modal/AcademyAvtokratiya/AssignCourseModal/AssignCourseModal';
import Icon from '../../../../components/UI/Icon/Icon';
import { API_BASE_URL } from '../../../../api/api';
import ProgressBar from '../../../../components/UI/ProgressBar/ProgressBar';
import BackNavigation from '../../../../components/UI/BackNavigation/BackNavigation';
import Pagination from '../../../../components/UI/Pagination/Pagination';
import './CoursesPage.css';
import Metric from '../../../../components/UI/Metric/Metric';

const CoursesPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [courses, setCourses] = useState([]);
  const [filteredCourses, setFilteredCourses] = useState([]);
  const [types_business, setTypesBusiness] = useState([]);
  const [tags, setTags] = useState([]);
  const [positions, setPositions] = useState([]);
  const [selectedBusinessType, setSelectedBusinessType] = useState('');
  const [selectedTags, setSelectedTags] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [userProgress, setUserProgress] = useState({});
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [user, setUser] = useState(null);
  const [searchTimeout, setSearchTimeout] = useState(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [businessDropdownOpen, setBusinessDropdownOpen] = useState(false);
  const [selectedPositionIds, setSelectedPositionIds] = useState([]);
  const [favoriteCourses, setFavoriteCourses] = useState([]);
  const [loadingFavorites, setLoadingFavorites] = useState(false);
  const [showOnlyFavorites, setShowOnlyFavorites] = useState(false);
  const [imageVersion, setImageVersion] = useState(Date.now());
  const [viewMode, setViewMode] = useState('grid');
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalItems: 0,
    itemsPerPage: 6,
    hasNextPage: false,
    hasPrevPage: false
  });
  const dropdownRef = useRef(null);
  const businessDropdownRef = useRef(null);

  const isLPR = JSON.parse(localStorage.getItem('user'))?.positions?.some(position => position?.name === 'lpr' || position?.name === 'expert');
  const imageBaseUrl = 'https://academy-avtokratiya.storage.yandexcloud.net';
  const isAvtokratiyaPage = location.pathname.includes('/avtokratiya');
  
  useEffect(() => {
    if (isAvtokratiyaPage)
      document.title = `Курсы | Автократия`;
    else
      document.title = `Курсы | Академия Автократии`;
  }, [isAvtokratiyaPage]);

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

      const response = await fetch(`${API_BASE_URL}/user/favorites/courses`, {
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

  const loadCourses = useCallback(async (search = '', selectedPositionIds = [], page = 1, showOnlyFav = showOnlyFavorites, businessType = selectedBusinessType, tags = selectedTags) => {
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
      
      url.searchParams.append('page', page);
      url.searchParams.append('limit', 6);
      
      if (showOnlyFav) {
        url.searchParams.append('favorites', 'true');
      }
      
      if (businessType && businessType !== '') {
        url.searchParams.append('businessType', businessType);
      }

      if (tags && tags.length > 0) {
        tags.forEach(tagId => {
          url.searchParams.append('tags', tagId);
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
        setFilteredCourses(data.courses);
        setPagination(data.pagination || {
          currentPage: page,
          totalPages: 1,
          totalItems: 0,
          itemsPerPage: 6,
          hasNextPage: false,
          hasPrevPage: false
        });
        
        await loadUserProgress(data.courses);
      } else {
        console.error('Ошибка загрузки курсов:', data.message);
      }
    } catch (error) {
      console.error('Ошибка загрузки курсов:', error);
    } finally {
      setLoading(false);
    }
  }, [isAvtokratiyaPage, showOnlyFavorites, selectedBusinessType, selectedTags]);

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
    }
  };

  const loadTags = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/platform/tags`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();
      
      if (data.success) {
        setTags(data.tags);
      } else {
        console.error('Ошибка загрузки тегов');
      }
    } catch (error) {
      console.error('Ошибка загрузки тегов:', error);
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
        const filteredPositions = data.positions.filter(position => position.id !== 1 && position.id !== 6);
        setPositions(filteredPositions);
      } else {
        console.error('Ошибка загрузки должностей');
      }
    } catch (error) {
      console.error('Ошибка загрузки должностей:', error);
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
        const progressByCourse = {};
        
        courses.forEach(course => {
          const courseProgress = data.progress.filter(p => 
            course.lessons && course.lessons.some(lesson => lesson.id === p.id_lesson)
          );
          
          const totalScores = course.total_scores || 0;
          const earnedScores = courseProgress.reduce((sum, p) => sum + (p.score || 0), 0);
          
          progressByCourse[course.id] = {
            earnedScores,
            totalScores,
            percentage: totalScores > 0 ? Math.round((earnedScores / totalScores) * 100) : 0,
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

  useEffect(() => {
    loadCourses(searchQuery, selectedPositionIds, 1, showOnlyFavorites, selectedBusinessType, selectedTags);
    loadTypesBusiness();
    loadTags();
    loadPositions(); 
  }, [searchQuery, selectedPositionIds, showOnlyFavorites, selectedBusinessType, selectedTags]);

  useEffect(() => {
    setSearchQuery('');
    setSelectedPositionIds([]);
    setSelectedBusinessType('');
    setShowOnlyFavorites(false);
    loadCourses('', [], 1, false, '');
  }, [isAvtokratiyaPage]);

  const handleTagClick = (tagId) => {
    const newSelectedTags = selectedTags.includes(tagId) 
      ? selectedTags.filter(id => id !== tagId)
      : [...selectedTags, tagId];
    
    setSelectedTags(newSelectedTags);
  };

  const handleSearchChange = (e) => {
    const value = e.target.value;
    setSearchQuery(value);
    
    if (searchTimeout) {
      clearTimeout(searchTimeout);
    }
    
    const timeout = setTimeout(() => {
      loadCourses(value, selectedPositionIds, 1, showOnlyFavorites, selectedBusinessType);
    }, 500);
    
    setSearchTimeout(timeout);
  };

  useEffect(() => {
    return () => {
      if (searchTimeout) {
        clearTimeout(searchTimeout);
      }
    };
  }, [searchTimeout]);

  const handleCourseClick = (courseId) => {
    if (isAvtokratiyaPage)
      navigate(`/avtokratiya/course/${courseId}`);
    else
      navigate(`/course/${courseId}`);
  };

  const handleAssignCourse = (course, e) => {
    e.stopPropagation();
    setSelectedCourse([course]);
    setAssignModalOpen(true);
  };

  const handleCloseAssignModal = () => {
    setAssignModalOpen(false);
    setSelectedCourse(null);
  };

  const toggleDropdown = () => {
    setDropdownOpen(!dropdownOpen);
  };
  
  const handlePositionCheckboxChange = (positionId) => {
    const newSelectedPositionIds = selectedPositionIds.includes(positionId) 
      ? selectedPositionIds.filter(id => id !== positionId)
      : [...selectedPositionIds, positionId];
    
    setSelectedPositionIds(newSelectedPositionIds);
    loadCourses(searchQuery, newSelectedPositionIds, 1, showOnlyFavorites, selectedBusinessType);
  };

  const handleClickOutside = useCallback((event) => {
    if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
      setDropdownOpen(false);
    }
    if (businessDropdownRef.current && !businessDropdownRef.current.contains(event.target)) {
      setBusinessDropdownOpen(false);
    }
  }, []);

  useEffect(() => {
    if (dropdownOpen || businessDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    } else {
      document.removeEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [dropdownOpen, businessDropdownOpen, handleClickOutside]);

  const toggleFavorite = useCallback(async (courseId, e) => {
    e.stopPropagation();
    
    try {
      setLoadingFavorites(true);
      const token = localStorage.getItem('token');
      const isFavorite = favoriteCourses.includes(courseId);

      const response = await fetch(`${API_BASE_URL}/user/favorites/courses/${courseId}`, {
        method: isFavorite ? 'DELETE' : 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          if (isFavorite) {
            setFavoriteCourses(prev => prev.filter(id => id !== courseId));
          } else {
            setFavoriteCourses(prev => [...prev, courseId]);
          }
          loadCourses(searchQuery, selectedPositionIds, pagination.currentPage, showOnlyFavorites, selectedBusinessType);
        }
      }
    } catch (error) {
      console.error('Ошибка обновления избранного:', error);
    } finally {
      setLoadingFavorites(false);
    }
  }, [favoriteCourses, searchQuery, selectedPositionIds, pagination.currentPage, showOnlyFavorites, selectedBusinessType]);

  const handleBack = () => {
    navigate('/avtokratiya');
  };

  const handlePageChange = (page) => {
    loadCourses(searchQuery, selectedPositionIds, page, showOnlyFavorites, selectedBusinessType);
    const headerElement = document.getElementById('header-page');
    if (headerElement) {
      headerElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleBusinessTypeChange = (type) => {
    setSelectedBusinessType(type);
    loadCourses(searchQuery, selectedPositionIds, 1, showOnlyFavorites, type);
  };

  const handleFavoriteFilter = () => {
    const newShowOnlyFavorites = !showOnlyFavorites;
    setShowOnlyFavorites(newShowOnlyFavorites);
    loadCourses(searchQuery, selectedPositionIds, 1, newShowOnlyFavorites, selectedBusinessType);
  };

  // Функция проверки: является ли урок новым (дата не старше 10 дней)
  const isLessonNew = (dateString) => {
    if (!dateString) return false;
    
    const lessonDate = new Date(dateString);
    const currentDate = new Date();
    
    // Обнуляем время для корректного сравнения только по датам
    lessonDate.setHours(0, 0, 0, 0);
    currentDate.setHours(0, 0, 0, 0);
    
    const diffTime = currentDate - lessonDate;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    // Если разница в днях от 0 до 10 включительно — показываем метку "Новое"
    return diffDays >= 0 && diffDays <= 14;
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
        <div className="header-page" id='header-page'>
          {isAvtokratiyaPage &&
            <div className='back-section' onClick={handleBack} style={{marginBottom: "10px"}}>
              <Icon url='/images/icons/arrow_back.svg' width={5} height={10} />
              <span className="back-navigation__text">Назад</span>
            </div>
          }
          <div className='header-top'>
            <div className="header-left">
              {isAvtokratiyaPage ? <Icon url='/images/icons/avtokratiya_sections/courses.svg' width="48px" height="48px"/> : <Icon url='/images/icons/book.svg' width="48px" height="48px"/>}
              <h1 className="h1">
                {/* {(user?.positions.length > 1 || user?.positions[0]?.name === 'lpr' || user?.positions[0]?.name === 'expert')
                ? "Курсы" :
                user?.positions[0]?.ru_name
                } */}
                Курсы
              </h1>
            </div>
            <div className='header-right'>
              <div className={`search-input-wrapper ${(user?.positions.length > 1 || user?.positions[0]?.name === 'lpr' || user?.positions[0]?.name === 'expert') ? '' : 'search-input-wrapper-employee'}`}>
                <span className="search-prefix"><Icon url='/images/icons/search.svg' width="20px" height="20px"/></span>
                <input
                  type="text"
                  placeholder="Поиск..."
                  value={searchQuery}
                  onChange={handleSearchChange}
                  className="form-input"
                />
              </div>
              <div className="filter-section">
                {((positions.length > 0 && (user?.positions.length > 1 || user?.positions[0]?.name === 'lpr' || user?.positions[0]?.name === 'expert')) && !isAvtokratiyaPage) &&
                (
                  <div className="positions-dropdown-filter" ref={dropdownRef}>
                    <div className="dropdown">
                      <button className="dropdown-toggle form-select" onClick={toggleDropdown}>
                        Должности
                      </button>
                      <div className={`dropdown-menu ${dropdownOpen ? 'show' : ''}`} style={{left:"0"}}>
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

                {((types_business.length > 0 && (user?.positions.length > 1 || user?.positions[0]?.name === 'lpr' || user?.positions[0]?.name === 'expert')) || isAvtokratiyaPage) && (
                  <div className="positions-dropdown-filter" ref={businessDropdownRef}>
                    <div className="dropdown">
                      <button 
                        className="dropdown-toggle form-select" 
                        onClick={() => setBusinessDropdownOpen(!businessDropdownOpen)}
                      >
                        Тип бизнеса
                      </button>
                      <div className={`dropdown-menu ${businessDropdownOpen ? 'show' : ''}`} style={{left:"0"}}>
                        <div className="dropdown-item">
                          <label className="checkbox-label">
                            <input
                              type="radio"
                              className="radio-input"
                              checked={selectedBusinessType === ''}
                              onChange={() => {
                                handleBusinessTypeChange('');
                                setBusinessDropdownOpen(false);
                              }}
                            />
                            <span className="checkbox-text">Все</span>
                          </label>
                        </div>
                        {types_business.map((type, index) => (
                          <div key={index} className="dropdown-item">
                            <label className="checkbox-label">
                              <input
                                type="radio"
                                className="radio-input"
                                checked={selectedBusinessType === type.name}
                                onChange={() => {
                                  handleBusinessTypeChange(type.name);
                                  setBusinessDropdownOpen(false);
                                }}
                              />
                              <span className="checkbox-text">{type.name}</span>
                            </label>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                <div className="favorite-filter">
                  <button 
                    className={`favorite-toggle-btn ${showOnlyFavorites ? 'active' : ''}`}
                    onClick={handleFavoriteFilter}
                  >
                    <img 
                      src="/images/icons/heart_gray.svg" 
                      alt="Избранное"
                      className="heart-icon"
                      width="20" 
                      height="17"
                    />
                  </button>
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
          {/* <div className='header-bottom'>
            <div className={`search-input-wrapper ${(user?.positions.length > 1 || user?.positions[0]?.name === 'lpr' || user?.positions[0]?.name === 'expert') ? '' : 'search-input-wrapper-employee'}`}>
              <span className="search-prefix"><Icon url='/images/icons/search.svg' width="20px" height="20px"/></span>
              <input
                type="text"
                placeholder="Поиск..."
                value={searchQuery}
                onChange={handleSearchChange}
                className="form-input"
              />
            </div>
            <div className="filter-section">
              <div className="favorite-filter">
                <button 
                  className={`favorite-toggle-btn ${showOnlyFavorites ? 'active' : ''}`}
                  onClick={handleFavoriteFilter}
                >
                  <img 
                    src="/images/icons/heart_gray.svg" 
                    alt="Избранное"
                    className="heart-icon"
                    width="20" 
                    height="17"
                  />
                </button>
              </div>

              {((positions.length > 0 && (user?.positions.length > 1 || user?.positions[0]?.name === 'lpr' || user?.positions[0]?.name === 'expert')) && !isAvtokratiyaPage) &&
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

              {((types_business.length > 0 && (user?.positions.length > 1 || user?.positions[0]?.name === 'lpr' || user?.positions[0]?.name === 'expert')) || isAvtokratiyaPage) && (
                <div className="positions-dropdown-filter" ref={businessDropdownRef}>
                  <div className="dropdown">
                    <button 
                      className="dropdown-toggle form-select" 
                      onClick={() => setBusinessDropdownOpen(!businessDropdownOpen)}
                    >
                      Тип бизнеса
                    </button>
                    <div className={`dropdown-menu ${businessDropdownOpen ? 'show' : ''}`}>
                      <div className="dropdown-item">
                        <label className="checkbox-label">
                          <input
                            type="radio"
                            className="radio-input"
                            checked={selectedBusinessType === ''}
                            onChange={() => {
                              handleBusinessTypeChange('');
                              setBusinessDropdownOpen(false);
                            }}
                          />
                          <span className="checkbox-text">Все</span>
                        </label>
                      </div>
                      {types_business.map((type, index) => (
                        <div key={index} className="dropdown-item">
                          <label className="checkbox-label">
                            <input
                              type="radio"
                              className="radio-input"
                              checked={selectedBusinessType === type.name}
                              onChange={() => {
                                handleBusinessTypeChange(type.name);
                                setBusinessDropdownOpen(false);
                              }}
                            />
                            <span className="checkbox-text">{type.name}</span>
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div> */}
        </div>

        {((tags.length > 0 && (user?.positions.length > 1 || user?.positions[0]?.name === 'lpr' || user?.positions[0]?.name === 'expert')) || isAvtokratiyaPage) && (
          <div className="tags-section">
            {tags.map((tag, index) => (
              <button
                key={index}
                className={`tag-btn ${selectedTags.includes(tag.id) ? 'active' : ''}`}
                onClick={() => handleTagClick(tag.id)}
              >
                {tag.name}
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
                    <div className="course-type" style={{backgroundColor: course.id_type_user === 1 ? "rgba(255, 255, 255, 0.3)" : course.type_user_color, fontStyle: course.id_type_user === 1 ? "normal" : course.type_user_font_style}}>
                      {(course?.id_type_user === 1) ?
                        course.business_type
                        : (
                          <div style={{display:"flex", alignItems:"center", gap:"5px",height:"15px"}}>
                            <Icon url='/images/icons/star_white.svg' width={12} height={12} />
                            <img src={`${imageBaseUrl}/partners/${course.id_type_user}_text.svg?v=${imageVersion}`} height={10}></img>
                          </div>
                        )
                      }
                    </div>
                    <img 
                      src={`${imageBaseUrl}/courses/${course.id}.png?v=${imageVersion}`}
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
                    {isLessonNew(course.date) && (
                      <div className="course-new">Новое</div>
                    )}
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
            {filteredCourses.length === 0 && !loading && (
              <div className="not-found">
                {searchQuery.trim() || selectedBusinessType || selectedPositionIds.length > 0
                  ? `По вашему запросу ничего не найдено`
                  : 'Курсы не найдены'}
              </div>
            )}
          </div>

          {pagination.totalPages > 1 && (
            <Pagination
              currentPage={pagination.currentPage}
              totalPages={pagination.totalPages}
              onPageChange={handlePageChange}
            />
          )}
        </div>
      </div>
      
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