const express = require('express');
const { getEmployees,
        getPositions,
        addEmployee,
        getEmployee,
        getEmployeeCoursesWithProgress,
        getEmployeeActivity,
        resetEmployeeProgress,
        updateEmployee,
        deleteEmployee,
        getEmployeeUnassignedCourses,
        getQuantityEmployees,
        getEmployeeBirthdays,
        getEmployeeRating,
        getEmployeeAccess,
        resetEmployeeCourseProgress,
        unassignEmployeeCourse } = require('../controllers/employeeController');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticateToken, getEmployees);
router.get('/positions', authenticateToken, getPositions);
router.post('/', authenticateToken, addEmployee);
router.get('/quantity', authenticateToken, getQuantityEmployees);
router.get('/employee-birthdays', authenticateToken, getEmployeeBirthdays);
router.get('/employee-rating', authenticateToken, getEmployeeRating);
router.get('/:employeeId', authenticateToken, getEmployee);
router.get('/:employeeId/courses-with-progress', authenticateToken, getEmployeeCoursesWithProgress);
router.get('/:employeeId/unassigned-courses', authenticateToken, getEmployeeUnassignedCourses);
router.get('/:employeeId/activity', authenticateToken, getEmployeeActivity);
router.get('/:employeeId/access', authenticateToken, getEmployeeAccess);
router.post('/:employeeId/reset-progress', authenticateToken, resetEmployeeProgress);
router.put('/:employeeId', authenticateToken, updateEmployee);
router.delete('/:employeeId', authenticateToken, deleteEmployee);
router.post('/:employeeId/reset-course-progress/:courseId', authenticateToken, resetEmployeeCourseProgress);
router.delete('/:employeeId/unassign-course/:courseId', authenticateToken, unassignEmployeeCourse);

module.exports = router;