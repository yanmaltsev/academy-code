import React, { useEffect, useState } from 'react';
import './CheckEmployeesModal.css';
import Icon from '../../../UI/Icon/Icon';
import { adminFetch } from '../../../../api/adminFetch';

const AddHashtag = ({ isOpen, onClose, companyId, companyName }) => {
    const token = localStorage.getItem('adminToken');
    const [companies, setCompanies] = useState([]);

    useEffect(() => {
        const loadEployees = async () => {
            if (!isOpen || !companyId) return;

            const token = localStorage.getItem('adminToken');

            try {
                const companiesRes = await adminFetch(`http://localhost:5000/api/admin/getEmployees?companyId=${companyId}`, {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                });
                const companiesData = await companiesRes.json();

                if (companiesData.success) {
                    setCompanies(companiesData.requests);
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
                            {companies.length > 0 ? (
                                companies.map((c) => (
                                    <tr key={c.id}>
                                        <td>{c.id}</td>
                                        <td>{c.name || '-'} {c.surname || '-'}</td>
                                        <td>{c.nickname || '-'}</td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="4">Нет компаний</td>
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