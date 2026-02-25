import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminHeader from '../AdminHeader/AdminHeader';
import AdminSideMenu from '../AdminSideMenu/AdminSideMenu';
import './AdminLayout.css';

const AdminLayout = ({ children }) => {
    const navigate = useNavigate();

    // Если не авторизован как админ, кидаем на авторизацию
    useEffect(() => {
            const token = localStorage.getItem('adminToken');
            if (!token) {
                navigate('/admin/login');
            }
    }, [navigate]);

    return (
        <div className="layout-admin">
            <AdminSideMenu />
            <main className="admin-main-content">
                <AdminHeader />
                {children}
            </main>
        </div>
    );
};

export default AdminLayout;