import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';

import Layout from './components/common/UserCommon/Layout/Layout';
import AdminLayout from './components/common/AdminCommon/AdminLayout/AdminLayout';
import ProtectedRoute from './components/ProtectedRoute/ProtectedRoute';

import HomePage from './pages/HomePage';
import TermsPage from './pages/TermsPage';
import PrivacyPolicyPage from './pages/PrivacyPolicyPage';
import PublicOfferPage from './pages/PublicOfferPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import JoinCommunityPage from './pages/JoinCommunityPage';
import EmployeesPage from './pages/AcademyAvtokratiya/Employees/EmployeesPage/EmployeesPage';
import EmployeePage from './pages/AcademyAvtokratiya/Employees/EmployeePage/EmployeePage';
import CoursesPage from './pages/AcademyAvtokratiya/Courses/CoursesPage/CoursesPage';
import CoursePage from './pages/AcademyAvtokratiya/Courses/CoursePage/CoursePage';
import CourseReportPage from './pages/AcademyAvtokratiya/Courses/CourseReportPage/CourseReportPage';
import LessonPage from './pages/AcademyAvtokratiya/Lessons/LessonPage/LessonPage';
import TestPage from './pages/AcademyAvtokratiya/Lessons/TestPage/TestPage';
import ConfirmEmailPage from './pages/AcademyAvtokratiya/ConfirmEmailPage/ConfirmEmailPage';

import AdditionalMaterialsPage from './pages/AcademyAvtokratiya/Lessons/AdditionalMaterialsPage/AdditionalMaterialsPage';
import DiskPage from './pages/AcademyAvtokratiya/Disk/DiskPage/DiskPage';
import AvtokratiyaPage from './pages/Avtokratiya/AvtokratiyaPage/AvtokratiyaPage';
import ClubPage from './pages/Avtokratiya/ClubPage/ClubPage';
import MaterialsPage from './pages/Avtokratiya/Sections/Materials/MaterialsPage/MaterialsPage';
import LessonsPage from './pages/Avtokratiya/Sections/Lessons/LessonsPage/LessonsPage';
import MaterialPage from './pages/Avtokratiya/Sections/Materials/MaterialPage/MaterialPage';

import AdminDashboardPage from './pages/Admin/AdminDashboardPage/AdminDashboardPage';
import FeedbackPage from './pages/Admin/FeedbackPage/FeedbackPage';
import AdminLoginPage from './pages/Admin/AdminLoginPage/AdminLoginPage';
import CarBusinessPage from './pages/Admin/CarBusinessPage/CarBusinessPage';
import CompaniesPage from './pages/Admin/CompaniesPage/CompaniesPage';
import PositionsPage from './pages/Admin/PositionsPage/PositionsPage';
import HashtagsPage from './pages/Admin/HashtagsPage/HashtagsPage';

import './styles/globals.css';
import './styles/admin.css';

function App() {
  useEffect(() => {
    // Запрет контекстного меню (правой кнопки мыши)
    const handleContextMenu = (e) => {
      e.preventDefault();
      return false;
    };

    // Запрет выделения текста
    const handleSelectStart = (e) => {
      e.preventDefault();
      return false;
    };

    // Запрет перетаскивания
    const handleDragStart = (e) => {
      e.preventDefault();
      return false;
    };

    // Запрет копирования (Ctrl+C)
    const handleCopy = (e) => {
      e.preventDefault();
      return false;
    };

    // Запрет вырезания (Ctrl+X)
    const handleCut = (e) => {
      e.preventDefault();
      return false;
    };

    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('selectstart', handleSelectStart);
    document.addEventListener('dragstart', handleDragStart);
    document.addEventListener('copy', handleCopy);
    document.addEventListener('cut', handleCut);

    return () => {
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('selectstart', handleSelectStart);
      document.removeEventListener('dragstart', handleDragStart);
      document.removeEventListener('copy', handleCopy);
      document.removeEventListener('cut', handleCut);
    };
  }, []);

  return (
    <Router>
      <div className="App">
        <Routes>
          <Route path="/" element={<Layout><HomePage /></Layout>} />
          <Route path="/terms" element={<Layout><TermsPage /></Layout>} />
          <Route path="/privacy" element={<Layout><PrivacyPolicyPage /></Layout>} />
          <Route path="/join" element={<Layout><JoinCommunityPage /></Layout>} />
          <Route path="/offer" element={<Layout><PublicOfferPage /></Layout>} />
          <Route path="/reset-password" element={<Layout><ResetPasswordPage /></Layout>} />
          
          <Route path="/employees" element={<Layout><EmployeesPage /></Layout>} />
          <Route path="/employees/:employeeId" element={<Layout><EmployeePage /></Layout>} />
          <Route path="/courses" element={<Layout><CoursesPage /></Layout>} />
          <Route path="/course/:courseId" element={<Layout><CoursePage /></Layout>} />
          <Route path="/course/:courseId/lesson/:lessonId" element={<Layout><LessonPage /></Layout>} />
          <Route path="/additional-materials/:courseId" element={<Layout><AdditionalMaterialsPage /></Layout>} />
          <Route path="/course/:courseId/test/:lessonId" element={<Layout><TestPage /></Layout>} />
          <Route path="/course/:courseId/report" element={<Layout><CourseReportPage /></Layout>} />
          <Route path="/disk" element={<Layout><DiskPage /></Layout>} />
          <Route path="/disk/folder/:folderId" element={<Layout><DiskPage /></Layout> } />
          <Route path="/confirm-email" element={<Layout><ConfirmEmailPage /></Layout>} />

          <Route path="/avtokratiya" element={
            <ProtectedRoute pageId={3}>
              <Layout><AvtokratiyaPage /></Layout>
            </ProtectedRoute>
          } />
          
          <Route path="/avtokratiya/courses" element={
            <ProtectedRoute pageId={3}>
              <Layout><CoursesPage /></Layout>
            </ProtectedRoute>
          } />
          
          <Route path="/avtokratiya/course/:courseId" element={
            <ProtectedRoute pageId={3}>
              <Layout><CoursePage /></Layout>
            </ProtectedRoute>
          } />
          
          <Route path="/avtokratiya/course/:courseId/lesson/:lessonId" element={
            <ProtectedRoute pageId={3}>
              <Layout><LessonPage /></Layout>
            </ProtectedRoute>
          } />
          
          <Route path="/avtokratiya/additional-materials/:courseId" element={
            <ProtectedRoute pageId={3}>
              <Layout><AdditionalMaterialsPage /></Layout>
            </ProtectedRoute>
          } />
          
          <Route path="/avtokratiya/course/:courseId/test/:lessonId" element={
            <ProtectedRoute pageId={3}>
              <Layout><TestPage /></Layout>
            </ProtectedRoute>
          } />
          
          <Route path="/avtokratiya/course/:courseId/report" element={
            <ProtectedRoute pageId={3}>
              <Layout><CourseReportPage /></Layout>
            </ProtectedRoute>
          } />
          
          <Route path="/avtokratiya/club" element={
            <ProtectedRoute pageId={3}>
              <Layout><ClubPage /></Layout>
            </ProtectedRoute>
          } />
          
          <Route path="/avtokratiya/fm" element={
            <ProtectedRoute pageId={3}>
              <Layout><MaterialsPage /></Layout>
            </ProtectedRoute>
          } />
          
          <Route path="/avtokratiya/fm/:materialId" element={
            <ProtectedRoute pageId={3}>
              <Layout><MaterialPage /></Layout>
            </ProtectedRoute>
          } />
          
          <Route path="/avtokratiya/materials" element={
            <ProtectedRoute pageId={3}>
              <Layout><MaterialsPage /></Layout>
            </ProtectedRoute>
          } />
          
          <Route path="/avtokratiya/materials/:materialId" element={
            <ProtectedRoute pageId={3}>
              <Layout><MaterialPage /></Layout>
            </ProtectedRoute>
          } />
          
          <Route path="/avtokratiya/books" element={
            <ProtectedRoute pageId={3}>
              <Layout><MaterialsPage /></Layout>
            </ProtectedRoute>
          } />
          
          <Route path="/avtokratiya/books/:materialId" element={
            <ProtectedRoute pageId={3}>
              <Layout><MaterialPage /></Layout>
            </ProtectedRoute>
          } />
          
          <Route path="/avtokratiya/masterclass" element={
            <ProtectedRoute pageId={3}>
              <Layout><LessonsPage /></Layout>
            </ProtectedRoute>
          } />
          
          <Route path="/avtokratiya/live" element={
            <ProtectedRoute pageId={3}>
              <Layout><LessonsPage /></Layout>
            </ProtectedRoute>
          } />
          
          <Route path="/avtokratiya/lectures" element={
            <ProtectedRoute pageId={3}>
              <Layout><LessonsPage /></Layout>
            </ProtectedRoute>
          } />
          
          <Route path="/avtokratiya/analysis" element={
            <ProtectedRoute pageId={3}>
              <Layout><LessonsPage /></Layout>
            </ProtectedRoute>
          } />
          
          <Route path="/avtokratiya/masterclass/:lessonId" element={
            <ProtectedRoute pageId={3}>
              <Layout><LessonPage /></Layout>
            </ProtectedRoute>
          } />
          
          <Route path="/avtokratiya/live/:lessonId" element={
            <ProtectedRoute pageId={3}>
              <Layout><LessonPage /></Layout>
            </ProtectedRoute>
          } />
          
          <Route path="/avtokratiya/lectures/:lessonId" element={
            <ProtectedRoute pageId={3}>
              <Layout><LessonPage /></Layout>
            </ProtectedRoute>
          } />
          
          <Route path="/avtokratiya/analysis/:lessonId" element={
            <ProtectedRoute pageId={3}>
              <Layout><LessonPage /></Layout>
            </ProtectedRoute>
          } />

          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/admin" element={<AdminLayout><AdminDashboardPage /></AdminLayout>} />
          <Route path="/admin/feedback" element={<AdminLayout><FeedbackPage /></AdminLayout>} />
          <Route path="/admin/car-business" element={<AdminLayout><CarBusinessPage /></AdminLayout>} />
          <Route path="/admin/companies" element={<AdminLayout><CompaniesPage /></AdminLayout>} />
          <Route path="/admin/positions" element={<AdminLayout><PositionsPage /></AdminLayout>} />
          <Route path="/admin/hashtags" element={<AdminLayout><HashtagsPage /></AdminLayout>} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;