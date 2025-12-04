import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/common/Layout/Layout';
import AddEmployeeModal from '../components/AddEmployeeModal/AddEmployeeModal';
import AssignCourseModal from '../components/AssignCourseModal/AssignCourseModal';
import './EmployeesPage.css';

const EmployeesPage = () => {
  const navigate = useNavigate();
  const [employees, setEmployees] = useState([]);
  const [filteredEmployees, setFilteredEmployees] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [employeeProgress, setEmployeeProgress] = useState({});

  useEffect(() => {
    loadEmployees();
  }, []);

  useEffect(() => {
    if (searchQuery.trim() === '') {
      setFilteredEmployees(employees);
    } else {
      const query = searchQuery.toLowerCase().trim();
      const queryWords = query.split(/\s+/).filter(word => word.length > 0);
      
      const filtered = employees.filter(employee => {
        const name = employee.name?.toLowerCase() || '';
        const surname = employee.surname?.toLowerCase() || '';
        const login = employee.login?.toLowerCase() || '';
        
        if (queryWords.length === 1) {
          const word = queryWords[0];
          return name.includes(word) || 
            surname.includes(word) || 
            login.includes(word) ||
            `${name} ${surname}`.includes(word) ||
            `${surname} ${name}`.includes(word);
        }
        
        if (queryWords.length === 2) {
          const [firstWord, secondWord] = queryWords;
          
          const nameSurnameMatch = name.includes(firstWord) && surname.includes(secondWord);
          const surnameNameMatch = surname.includes(firstWord) && name.includes(secondWord);
          const anyOrderMatch = (name.includes(firstWord) && surname.includes(secondWord)) ||
                              (name.includes(secondWord) && surname.includes(firstWord));
          
          return nameSurnameMatch || surnameNameMatch || anyOrderMatch;
        }
        
        return `${name} ${surname}`.includes(query) ||
                `${surname} ${name}`.includes(query) ||
                login.includes(query);
      });
      
      setFilteredEmployees(filtered);
    }
  }, [searchQuery, employees]);

  const loadEmployees = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/employees', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();
      
      if (data.success) {
        setEmployees(data.employees);
        setFilteredEmployees(data.employees);
        
        // Загружаем прогресс для каждого сотрудника
        await loadAllEmployeeProgress(data.employees);
      } else {
        console.error('Ошибка загрузки сотрудников:', data.message);
      }
    } catch (error) {
      console.error('Ошибка загрузки сотрудников:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadAllEmployeeProgress = async (employeesList) => {
    try {
      const token = localStorage.getItem('token');
      const progressData = {};
      
      // Загружаем прогресс для каждого сотрудника
      for (const employee of employeesList) {
        const response = await fetch(`http://localhost:5000/api/employees/${employee.id}/progress`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });

        const data = await response.json();
        if (data.success) {
          progressData[employee.id] = data.progress;
        }
      }
      
      setEmployeeProgress(progressData);
    } catch (error) {
      console.error('Ошибка загрузки прогресса сотрудников:', error);
    }
  };

  const handleEmployeeClick = (employee) => {
    navigate(`/employee/${employee.id}/progress`);
    };

  const handleBack = () => {
    navigate(`/`);
  };

  const handleAddEmployee = () => {
    setIsAddModalOpen(true);
  };

  const handleCloseAddModal = () => {
    setIsAddModalOpen(false);
  };

  const handleEmployeeAdded = () => {
    loadEmployees();
  };

  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
  };

  const handleCloseAssignModal = () => {
    setAssignModalOpen(false);
    setSelectedEmployee(null);
  };

  // Функция для расчета общего прогресса сотрудника
  const calculateEmployeeProgress = (employeeId) => {
    const progress = employeeProgress[employeeId];
    if (!progress) return { totalScore: 0, totalScoresPossible: 0, percentage: 0 };
    
    console.log(progress[0]);
    const totalScore = progress[0].grand_total_earned_scores;
    const totalScoresPossible = progress[0].grand_total_scores;
    const percentage = totalScoresPossible > 0 ? Math.round((totalScore / totalScoresPossible) * 100) : 0;
    
    return { totalScore, totalScoresPossible, percentage };
  };

  // Компонент прогресс-бара
  const ProgressBar = ({ progress, height = 8 }) => {
    return (
      <div className="progress-bar-container" style={{ height: `${height}px` }}>
        <div 
          className="progress-bar-fill"
          style={{ width: `${progress}%` }}
        ></div>
      </div>
    );
  };

  const formatEmployeeName = (employee) => {
    const name = employee.name || '';
    const surname = employee.surname || '';
    
    if (name && surname) {
      return `${name} ${surname.charAt(0)}.`;
    } else if (name) {
      return name;
    } else if (surname) {
      return surname;
    } else {
      return 'Не указано';
    }
  };

  return (
    <Layout>
      <div className="page">
        <div className="container">
          
          {/* Шапка страницы */}
          <div className="header-page">
            <div className="header-left">
              <button className="button button-white" onClick={handleBack}>
                Назад
              </button>
              <h1 className="h1">Сотрудники</h1>
            </div>
            
            <div className="header-right">
              <div className="search-container">
                <input
                  type="text"
                  placeholder="Поиск по имени/логину"
                  value={searchQuery}
                  onChange={handleSearchChange}
                  className="form-input"
                />
              </div>
              <button className="button button-primary" onClick={handleAddEmployee}>
                <svg className="add-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  <circle cx="8.5" cy="7" r="4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M20 8v6M23 11h-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                <span className="add-text">Добавить</span>
              </button>
            </div>
          </div>

          {/* Сетка сотрудников */}
          {loading ? (
            <div className="loading-employees">Загрузка сотрудников...</div>
          ) : (
            <div className="employees-grid">
              {filteredEmployees.map((employee) => {
                const progress = calculateEmployeeProgress(employee.id);
                
                return (
                 <div key={employee.id} className="card employee-card" onClick={() => handleEmployeeClick(employee)}>
                    <div className="employee-card-header">
                      <h3 className="h3">
                        {formatEmployeeName(employee)}
                      </h3>
                      {employee.position && (
                        <div className="badge">
                          {employee.position}
                        </div>
                      )}
                    </div>
                    
                    <p className="employee-login">
                      {employee.login || 'Логин не указан'}
                    </p>
                    
                    {/* Прогресс сотрудника */}
                    <div className="employee-progress-section">
                      <div className="progress-header">
                        <span className="progress-label">Прогресс: {progress.percentage}%</span>
                      </div>
                      <ProgressBar progress={progress.percentage} />
                      
                      <div className="progress-footer">
                        {progress && 
                        progress.totalScoresPossible != null && 
                        progress.totalScore != null && (
                        <div>
                            <span>Баллы: </span>
                            <span className="total-score">
                            {progress.totalScore}/{progress.totalScoresPossible}
                            </span>
                        </div>
                        )}
                        {/* <button 
                          className="button button-secondary assign-button"
                          onClick={(e) => handleAssignCourse(employee, e)}
                        >
                          Назначить курс
                        </button> */}
                      </div>
                    </div>
                  </div>
                );
              })}
              
              {filteredEmployees.length === 0 && searchQuery && (
                <div className="no-results">
                  Сотрудники по запросу "{searchQuery}" не найдены
                </div>
              )}
              
              {filteredEmployees.length === 0 && !searchQuery && (
                <div className="no-employees">
                  Нет сотрудников в вашей компании
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      
      <AddEmployeeModal 
        isOpen={isAddModalOpen}
        onClose={handleCloseAddModal}
        onEmployeeAdded={handleEmployeeAdded}
      />
      
      {selectedEmployee && (
        <AssignCourseModal
          isOpen={assignModalOpen}
          onClose={handleCloseAssignModal}
          employee={selectedEmployee}
        />
      )}
    </Layout>
  );
};

export default EmployeesPage;