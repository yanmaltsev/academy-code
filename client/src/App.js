import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Toaster } from 'sonner';
import Layout from './components/common/Layout/Layout';
import AdminLayout from './components/common/AdminLayout/AdminLayout';
import HomePage from './pages/HomePage';
import TermsPage from './pages/TermsPage';
import JoinCommunityPage from './pages/JoinCommunityPage';
import EmployeesPage from './pages/AcademyAvtokratiya/Employees/EmployeesPage/EmployeesPage';
import EmployeePage from './pages/AcademyAvtokratiya/Employees/EmployeePage/EmployeePage';
import CoursesPage from './pages/AcademyAvtokratiya/Courses/CoursesPage/CoursesPage';
import CoursePage from './pages/AcademyAvtokratiya/Courses/CoursePage/CoursePage';
import CourseReportPage from './pages/AcademyAvtokratiya/Courses/CourseReportPage/CourseReportPage';
import LessonPage from './pages/AcademyAvtokratiya/Lessons/LessonPage/LessonPage';
import TestPage from './pages/AcademyAvtokratiya/Lessons/TestPage/TestPage';
import PrivacyPolicyPage from './pages/PrivacyPolicyPage';
import AdditionalMaterialsPage from './pages/AcademyAvtokratiya/Lessons/AdditionalMaterialsPage/AdditionalMaterialsPage';
import DiskPage from './pages/AcademyAvtokratiya/Disk/DiskPage/DiskPage';
import AvtokratiyaPage from './pages/Avtokratiya/AvtokratiyaPage/AvtokratiyaPage';
import ClubPage from './pages/Avtokratiya/ClubPage/ClubPage';
import MaterialsPage from './pages/Avtokratiya/Sections/Materials/MaterialsPage/MaterialsPage';
import MaterialPage from './pages/Avtokratiya/Sections/Materials/MaterialPage/MaterialPage';
import AdminDashboard from './pages/admin/AdminDashboard';
import Feedback from './pages/admin/Feedback';
import AdminLogin from './pages/admin/AdminLogin';
import Companies from './pages/admin/Companies';
import Positions from './pages/admin/Positions';
import CarBusiness from './pages/admin/CarBusiness';
import Hashtags from './pages/admin/Hashtags';
import Materials from './pages/admin/Materials';
import Questions from './pages/admin/Questions';
import Courses from './pages/admin/Courses';
import Lessons from './pages/admin/Lessons';
import Authors from './pages/admin/Authors';
import Banners from './pages/admin/Banners';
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
        {/* Уведомлялка для админки */}
        <Toaster position="top-right" richColors duration={4000} closeButton />
        <Routes>
          <Route path="/" element={<Layout><HomePage /></Layout>} />
          <Route path="/terms" element={<Layout><TermsPage /></Layout>} />
          <Route path="/privacy" element={<Layout><PrivacyPolicyPage /></Layout>} />
          <Route path="/join" element={<Layout><JoinCommunityPage /></Layout>} />
          <Route path="/employees" element={<Layout><EmployeesPage /></Layout>} />
          <Route path="/employees/:employeeId" element={<Layout><EmployeePage /></Layout>} />
          <Route path="/courses" element={<Layout><CoursesPage /></Layout>} />
          <Route path="/course/:courseId" element={<Layout><CoursePage /></Layout>} />
          <Route path="/course/:courseId/lesson/:lessonId" element={<Layout><LessonPage /></Layout>} />
          <Route path="/additional-materials/:courseId" element={<Layout><AdditionalMaterialsPage /></Layout>} />
          <Route path="/course/:courseId/test/:lessonId" element={<Layout><TestPage /></Layout>} />
          <Route path="/course/:courseId/report" element={<Layout><CourseReportPage /></Layout>} />
          <Route path="/disk" element={<Layout><DiskPage /></Layout>} />
          <Route path="/disk/folder/:folderId" element={<Layout><DiskPage /></Layout>} />
          <Route path="/avtokratiya" element={<Layout><AvtokratiyaPage /></Layout>} />
          <Route path="/avtokratiya/club" element={<Layout><ClubPage /></Layout>} />
          <Route path="/avtokratiya/fm" element={<Layout><MaterialsPage /></Layout>} />
          <Route path="/avtokratiya/fm/:materialId" element={<Layout><MaterialPage /></Layout>} />
          <Route path="/avtokratiya/materials" element={<Layout><MaterialsPage /></Layout>} />
          <Route path="/avtokratiya/materials/:materialId" element={<Layout><MaterialPage /></Layout>} />
          <Route path="/avtokratiya/books" element={<Layout><MaterialsPage /></Layout>} />
          <Route path="/avtokratiya/books/:materialId" element={<Layout><MaterialPage /></Layout>} />
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/admin" element={<AdminLayout><AdminDashboard /></AdminLayout>} />
          <Route path="/admin/feedback" element={<AdminLayout><Feedback /></AdminLayout>} />
          <Route path="/admin/banner" element={<AdminLayout><Banners /></AdminLayout>} />
          <Route path="/admin/companies" element={<AdminLayout><Companies /></AdminLayout>} />
          <Route path="/admin/authors" element={<AdminLayout><Authors /></AdminLayout>} />
          <Route path="/admin/positions" element={<AdminLayout><Positions /></AdminLayout>} />
          <Route path="/admin/carBusiness" element={<AdminLayout><CarBusiness /></AdminLayout>} />
          <Route path="/admin/hashtags" element={<AdminLayout><Hashtags /></AdminLayout>} />
          <Route path="/admin/materials" element={<AdminLayout><Materials /></AdminLayout>} />
          <Route path="/admin/questions" element={<AdminLayout><Questions /></AdminLayout>} />
          <Route path="/admin/courses" element={<AdminLayout><Courses /></AdminLayout>} />
          <Route path="/admin/lessons" element={<AdminLayout><Lessons /></AdminLayout>} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;