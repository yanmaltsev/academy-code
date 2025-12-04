import React, { useState, useEffect } from 'react';
import './AssignCourseModal.css';

const AssignCourseModal = ({ 
  isOpen, 
  onClose, 
  courses,
  positionId 
}) => {
  const [employees, setEmployees] = useState([]);
  const [selectedEmployees, setSelectedEmployees] = useState([]);
  const [initialSelected, setInitialSelected] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');

  const isMultipleCourses = courses && courses.length > 1;
  const courseIds = courses ? courses.map(course => course.id) : [];

  useEffect(() => {
    if (isOpen && courses && courses.length > 0) {
      loadEmployees();
    }
  }, [isOpen, positionId, JSON.stringify(courseIds)]);

  const loadEmployees = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      
      // Для одного курса передаем course_id, для нескольких - нет
      const courseIdParam = isMultipleCourses ? '' : `&course_id=${courseIds[0]}`;
      const url = `http://localhost:5000/api/employees?position_id=${positionId}${courseIdParam}`;

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();
      
      if (data.success) {
        setEmployees(data.employees);
        
        if (isMultipleCourses) {
          // Для режима "Назначить все" изначально НИКТО не выбран
          setSelectedEmployees([]);
          setInitialSelected([]);
        } else {
          // Для одного курса - выбираем тех, кому уже назначен курс
          const assignedEmployeeIds = data.employees
            .filter(emp => emp.is_assigned)
            .map(emp => emp.id);
          
          console.log('Назначенные сотрудники:', assignedEmployeeIds); // Для отладки
          console.log('Все сотрудники:', data.employees.map(emp => ({ 
            id: emp.id, 
            name: emp.name, 
            is_assigned: emp.is_assigned 
          }))); // Для отладки
          
          setSelectedEmployees(assignedEmployeeIds);
          setInitialSelected(assignedEmployeeIds);
        }
      } else {
        setMessage('Ошибка загрузки сотрудников');
      }
    } catch (error) {
      console.error('Ошибка загрузки сотрудников:', error);
      setMessage('Ошибка подключения к серверу');
    } finally {
      setLoading(false);
    }
  };

  const handleEmployeeSelect = (employeeId) => {
    setSelectedEmployees(prev => {
      if (prev.includes(employeeId)) {
        return prev.filter(id => id !== employeeId);
      } else {
        return [...prev, employeeId];
      }
    });
  };

  const handleSelectAll = () => {
    if (selectedEmployees.length === employees.length) {
      setSelectedEmployees([]);
    } else {
      setSelectedEmployees(employees.map(emp => emp.id));
    }
  };

  const hasChanges = () => {
    if (isMultipleCourses) {
      // Для режима "Назначить все" изменения есть если выбраны сотрудники
      return selectedEmployees.length > 0;
    } else {
      // Для одного курса - стандартная логика сравнения
      if (selectedEmployees.length !== initialSelected.length) return true;
      
      const sortedSelected = [...selectedEmployees].sort();
      const sortedInitial = [...initialSelected].sort();
      
      return !sortedSelected.every((id, index) => id === sortedInitial[index]);
    }
  };

  const getEmployeesToUpdate = () => {
    if (isMultipleCourses) {
      // Для режима "Назначить все" - всех выбранных сотрудников нужно добавить ко всем курсам
      return { toAdd: selectedEmployees, toRemove: [] };
    } else {
      // Для одного курса - стандартная логика
      const toAdd = selectedEmployees.filter(id => !initialSelected.includes(id));
      const toRemove = initialSelected.filter(id => !selectedEmployees.includes(id));
      
      console.log('toAdd:', toAdd, 'toRemove:', toRemove); // Для отладки
      
      return { toAdd, toRemove };
    }
  };

  const handleAssign = async () => {
    if (!hasChanges()) {
      setMessage('Нет изменений для сохранения');
      return;
    }

    setSubmitting(true);
    setMessage('');

    try {
      const { toAdd, toRemove } = getEmployeesToUpdate();
      const token = localStorage.getItem('token');
      
      const response = await fetch('http://localhost:5000/api/courses/assign', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          course_ids: courseIds,
          user_ids_to_add: toAdd,
          user_ids_to_remove: toRemove,
          is_multiple: isMultipleCourses
        })
      });

      const data = await response.json();

      if (data.success) {
        setMessage(data.message);
        setInitialSelected(selectedEmployees);
        
        setTimeout(() => {
          onClose();
        }, 2000);
      } else {
        setMessage(data.message || 'Ошибка обновления назначения курсов');
      }
    } catch (error) {
      console.error('Ошибка обновления назначения курсов:', error);
      setMessage('Ошибка подключения к серверу');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const hasUnsavedChanges = hasChanges();

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content assign-modal" onClick={(e) => e.stopPropagation()}>
        
        <div className="modal-header">
          <h2 className="modal-title">
            {isMultipleCourses ? 'Назначить все курсы (' + courses.length + ')' : 'Назначить "'+ courses[0].name + '"'}
          </h2>
          <button className="close-button" onClick={onClose}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
        </div>

        <div className="modal-body">
          {loading ? (
            <div className="loading">Загрузка сотрудников...</div>
          ) : (
            <>
              <div className="employees-section">
                <div className="section-header">
                  <h4 className="section-title">
                    Сотрудники
                  </h4>
                  {employees.length > 0 && (
                    <button 
                      className="button button-white"
                      onClick={handleSelectAll}
                    >
                      {selectedEmployees.length === employees.length ? 'Снять выделение' : 'Выбрать всех'}
                    </button>
                  )}
                </div>

                <div className="employees-list">
                  {employees.map((employee) => (
                    <label key={employee.id} className="employee-item">
                      <input
                        type="checkbox"
                        checked={selectedEmployees.includes(employee.id)}
                        onChange={() => handleEmployeeSelect(employee.id)}
                        className="employee-checkbox"
                      />
                      <div className="employee-info">
                        <span className="employee-name">
                          {employee.name} {employee.surname}
                        </span>
                        <span className="employee-position">
                          {employee.position}
                        </span>
                      </div>
                    </label>
                  ))}
                </div>

                {employees.length === 0 && (
                  <div className="not-found">
                    Нет сотрудников с подходящей должностью
                  </div>
                )}
              </div>

              {message && (
                <div className={`modal-message ${message.includes('успешно') || message.includes('назначен') || message.includes('снят') ? 'success' : 'error'}`}>
                  {message}
                </div>
              )}

              <div className="modal-footer">
                <div></div>
                <div className="modal-actions">
                  <button 
                    className="button button-white"
                    onClick={onClose}
                  >
                    Отмена
                  </button>
                  <button 
                    className="button button-primary"
                    onClick={handleAssign}
                    disabled={submitting || !hasUnsavedChanges}
                  >
                    {submitting ? 'Сохранение...' : 'Сохранить'}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

      </div>
    </div>
  );
};

export default AssignCourseModal;