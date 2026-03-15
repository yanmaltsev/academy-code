// Страница вывода компаний
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './Companies.css';
import { adminFetch } from '../../api/adminFetch';

const Companies = () => {
    const navigate = useNavigate();
    const [companies, setCompanies] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadData = async () => {
            const token = localStorage.getItem('adminToken');

            setLoading(true);

            try {
                const companiesRes = await adminFetch('http://localhost:5000/api/admin/getCompanies', {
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
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, [navigate]);

    if (loading) return <div className="adminLoading">Загрузка...</div>;

    return (
        <div>
            <table className="adminTable">
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Компания</th>
                        <th>ЛПР</th>
                        <th>Кол-во сотрудников</th>
                    </tr>
                </thead>
                <tbody>
                    {companies.length > 0 ? (
                        companies.map((c) => (
                            <tr key={c.id}>
                                <td>{c.id}</td>
                                <td>{c.name || '-'}</td>
                                <td>{c.owners || '-'}</td>
                                <td>{c.total_employees || '-'}</td>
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
    );
};

export default Companies;