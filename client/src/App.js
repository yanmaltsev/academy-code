import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Layout from './components/common/Layout/Layout';
import AdminLayout from './components/common/AdminLayout/AdminLayout';
import HomePage from './pages/HomePage';
import TermsPage from './pages/TermsPage';
import JoinCommunityPage from './pages/JoinCommunityPage';
import EmployeesPage from './pages/EmployeesPage';
import CoursesPage from './pages/CoursesPage';
import CoursePage from './pages/CoursePage';
import CourseReportPage from './pages/CourseReportPage';
import LessonPage from './pages/LessonPage';
import FileLessonPage from './pages/FileLessonPage';
import TestPage from './pages/TestPage';
import PrivacyPolicyPage from './pages/PrivacyPolicyPage';
import AdditionalMaterialsPage from './pages/AdditionalMaterialsPage';
import AdditionalFilePage from './pages/AdditionalFilePage';
import DiskPage from './pages/DiskPage';
import AdminDashboard from './pages/admin/AdminDashboard';
import Feedback from './pages/admin/Feedback';
import AdminLogin from './pages/admin/AdminLogin';
import Companies from './pages/admin/Companies';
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
          <Route path="/employees" element={<Layout><EmployeesPage /></Layout>} />
          <Route path="/courses" element={<Layout><CoursesPage /></Layout>} />
          <Route path="/course/:courseId" element={<Layout><CoursePage /></Layout>} />
          <Route path="/course/:courseId/lesson/:lessonId" element={<Layout><LessonPage /></Layout>} />
          <Route path="/file/:fileId" element={<Layout><FileLessonPage /></Layout>} />
          <Route path="/additional-file/:fileId" element={<Layout><AdditionalFilePage /></Layout>} />
          <Route path="/additional-materials/:courseId" element={<Layout><AdditionalMaterialsPage /></Layout>} />
          <Route path="/course/:courseId/test/:lessonId" element={<Layout><TestPage /></Layout>} />
          <Route path="/course/:courseId/report" element={<Layout><CourseReportPage /></Layout>} />
          <Route path="/disk" element={<Layout><DiskPage /></Layout>} />
          <Route path="/disk/folder/:folderId" element={<Layout><DiskPage /></Layout>} />
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/admin" element={<AdminLayout><AdminDashboard /></AdminLayout>} />
          <Route path="/admin/feedback" element={<AdminLayout><Feedback /></AdminLayout>} />
          <Route path="/admin/companies" element={<AdminLayout><Companies /></AdminLayout>} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;