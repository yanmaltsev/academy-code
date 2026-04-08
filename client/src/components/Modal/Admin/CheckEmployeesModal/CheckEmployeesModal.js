import React, { useEffect, useState } from 'react';
import './CheckEmployeesModal.css';
import Icon from '../../../UI/Icon/Icon';
import { adminFetch } from '../../../../api/adminFetch';
import { API_BASE_URL } from '../../../../api/api';

const AddHashtag = ({ isOpen, onClose, companyId, companyName }) => {
    const token = localStorage.getItem('adminToken');
    const [employees, setEmployees] = useState([]);

    useEffect(() => {
        const loadEployees = async () => {
            if (!isOpen || !companyId) return;

            const token = localStorage.getItem('adminToken');

            try {
                const employeesRes = await adminFetch(`${API_BASE_URL}/company/employees?companyId=${companyId}`, {
                    method: 'GET',
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                });
                const employeesData = await employeesRes.json();

                if (employeesData.success) {
                    setEmployees(employeesData.requests);
                }
            } catch (e) {
                console.error('Ошибка при загрузке данных:', e);
            }
        };

        loadEployees();
    }, [isOpen, companyId]);

    const handleClose = () => {
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div className="modal-overlay" onMouseDown={handleClose}>
            <div className="modal-content" onMouseDown={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h2 className="modal-title">Просмотр сотрудников компании «{companyName}»</h2>
                    <button className="close-button" onClick={handleClose}>
                        <Icon width="30px" height="30px" url="/images/icons/close.svg" />
                    </button>
                </div>

                <div className="modal-body">
                    <table className="adminTable">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Сотрудник</th>
                                <th>Никнейм</th>
                            </tr>
                        </thead>
                        <tbody>
                            {employees.length > 0 ? (
                                employees.map((c) => (
                                    <tr key={c.id}>
                                        <td>{c.id}</td>
                                        <td>{c.name || '-'} {c.surname || '-'}</td>
                                        <td>{c.nickname || '-'}</td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="4">Нет сотрудников</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default AddHashtag;