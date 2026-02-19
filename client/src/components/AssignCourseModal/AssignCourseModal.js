import React, { useState, useEffect } from 'react';
import './AssignCourseModal.css';
import CustomTooltip from '../UI/CustomTooltip/CustomTooltip';

const AssignCourseModal = ({ 
  isOpen, 
  onClose, 
  courses
}) => {
  const [employees, setEmployees] = useState([]);
  const [selectedEmployees, setSelectedEmployees] = useState([]);
  const [initialSelected, setInitialSelected] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');

  const isMultipleCourses = courses && courses.length > 1;
  const courseIds = courses ? courses.map(course => course.id) : [];

  useEffect(() => {
    if (isOpen && courses && courses.length > 0) {
      loadEmployees();
    }
  }, [isOpen, JSON.stringify(courseIds)]);

  const loadEmployees = async () => {
    try {
      const token = localStorage.getItem('token');
      
      const courseIdParam = isMultipleCourses ? '' : `course_id=${courseIds[0]}`;
      const url = `/api/employees?${courseIdParam}`;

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
          setSelectedEmployees([]);
          setInitialSelected([]);
        } else {
          const assignedEmployeeIds = data.employees
            .filter(emp => emp.is_assigned)
            .map(emp => emp.id);
          
          setSelectedEmployees(assignedEmployeeIds);
          setInitialSelected(assignedEmployeeIds);
        }
      } else {
        setMessage('Ошибка загрузки сотрудников');
      }
    } catch (error) {
      console.error('Ошибка загрузки сотрудников:', error);
      setMessage('Ошибка подключения к серверу');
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

  const handleSelectAllInGroup = (groupEmployeeIds, checked) => {
    if (checked) {
      // Добавляем всех сотрудников группы к выбранным
      setSelectedEmployees(prev => {
        const newSelection = [...prev];
        groupEmployeeIds.forEach(id => {
          if (!newSelection.includes(id)) {
            newSelection.push(id);
          }
        });
        return newSelection;
      });
    } else {
      // Удаляем всех сотрудников группы из выбранных
      setSelectedEmployees(prev => 
        prev.filter(id => !groupEmployeeIds.includes(id))
      );
    }
  };

  const hasChanges = () => {
    if (isMultipleCourses) {
      return selectedEmployees.length > 0;
    } else {
      if (selectedEmployees.length !== initialSelected.length) return true;
      
      const sortedSelected = [...selectedEmployees].sort();
      const sortedInitial = [...initialSelected].sort();
      
      return !sortedSelected.every((id, index) => id === sortedInitial[index]);
    }
  };

  const getEmployeesToUpdate = () => {
    if (isMultipleCourses) {
      return { toAdd: selectedEmployees, toRemove: [] };
    } else {
      const toAdd = selectedEmployees.filter(id => !initialSelected.includes(id));
      const toRemove = initialSelected.filter(id => !selectedEmployees.includes(id));
      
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
      
      const response = await fetch('/api/courses/assign', {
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

  // Разделяем сотрудников на группы для режима одного курса
  const getGroupedEmployees = () => {
    if (isMultipleCourses) {
      // Для множественного выбора все сотрудники в одной группе
      return {
        unassigned: employees,
        assigned: []
      };
    } else {
      const unassigned = employees.filter(emp => !emp.is_assigned);
      const assigned = employees.filter(emp => emp.is_assigned);
      return { unassigned, assigned };
    }
  };

  const { unassigned, assigned } = getGroupedEmployees();

  // Проверяем, выбраны ли все сотрудники в группе
  const areAllSelectedInGroup = (groupEmployeeIds) => {
    return groupEmployeeIds.length > 0 && groupEmployeeIds.every(id => selectedEmployees.includes(id));
  };

  // Проверяем, выбран ли хотя бы один сотрудник в группе
  const areSomeSelectedInGroup = (groupEmployeeIds) => {
    return groupEmployeeIds.some(id => selectedEmployees.includes(id)) &&
           !groupEmployeeIds.every(id => selectedEmployees.includes(id));
  };

  return (
    <div className="modal-overlay" onMouseDown={onClose}>
      <div className="modal-content assign-modal" onMouseDown={(e) => e.stopPropagation()}>
        
        <div className="modal-header">
          <h2 className="modal-title">
            {isMultipleCourses ? 'Назначить все курсы (' + courses.length + ')' : courses[0]?.name}
          </h2>
          <button className="close-button" onClick={onClose}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
        </div>

        <div className="modal-body">
          <div className="employees-section">
            
            {/* Группа неназначенных сотрудников */}
            {unassigned.length > 0 && (
              <div className="employee-group">
                <div className="group-header">
                  <label className="group-header-label">
                    <h3>Назначить материал</h3>
                    <input
                      type="checkbox"
                      className="select-all-checkbox"
                      checked={areAllSelectedInGroup(unassigned.map(emp => emp.id))}
                      ref={(input) => {
                        if (input) {
                          input.indeterminate = areSomeSelectedInGroup(unassigned.map(emp => emp.id));
                        }
                      }}
                      onChange={(e) => handleSelectAllInGroup(
                        unassigned.map(emp => emp.id),
                        e.target.checked
                      )}
                    />Выбрать всех
                  </label>
                </div>
                <div className="employees-list">
                  {unassigned.map((employee) => (
                    <label key={`unassigned-${employee.id}`} className="employee-item">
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
              </div>
            )}

            {/* Группа назначенных сотрудников */}
            {assigned.length > 0 && (
              <div className="employee-group">
                <div className="group-header">
                  <label className="group-header-label">
                    <h3>Снять материал</h3>
                    <input
                      type="checkbox"
                      className="select-all-checkbox"
                      checked={areAllSelectedInGroup(assigned.map(emp => emp.id))}
                      ref={(input) => {
                        if (input) {
                          input.indeterminate = areSomeSelectedInGroup(assigned.map(emp => emp.id));
                        }
                      }}
                      onChange={(e) => handleSelectAllInGroup(
                        assigned.map(emp => emp.id),
                        e.target.checked
                      )}
                    />Выбрать всех
                  </label>
                </div>
                <div className="employees-list">
                  {assigned.map((employee) => (
                    <label key={`assigned-${employee.id}`} className="employee-item">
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
              </div>
            )}

            {employees.length === 0 && (
              <div className="not-found">
                Нет сотрудников с подходящей должностью
              </div>
            )}
          </div>

          {message && (
            <div className={`modal-message ${message.includes('успешно') || message.includes('назначен') || message.includes('снят') ? 'success-message' : 'error-message'}`}>
              {message}
            </div>
          )}

          {employees.length !== 0 && (
            <div className="modal-footer">
              <button 
                className="button button-white"
                onClick={onClose}
              >
                Отмена
              </button>
              <CustomTooltip 
                text={!hasUnsavedChanges ? "Внесите изменения" : ""}
                position="top"
                width="158px"
                delay={200}
              > 
                <button 
                  className="button button-primary"
                  onClick={handleAssign}
                  disabled={submitting || !hasUnsavedChanges}
                >
                  {submitting ? 'Сохранение...' : 'Сохранить'}
                </button>
              </CustomTooltip>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AssignCourseModal;