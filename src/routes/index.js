const express = require('express');
const { authenticate, authorize } = require('../middleware/auth');

// Controllers
const { register, login, getMe, changePassword } = require('../controllers/authController');
const { getAllTasks, getTaskById, createTask, updateTask, deleteTask, addComment, getStats } = require('../controllers/taskController');
const { getAllProjects, getProjectById, createProject, updateProject, deleteProject } = require('../controllers/projectController');
const { getAllUsers, getUserById, updateUser, deleteUser } = require('../controllers/userController');

const router = express.Router();

// ── AUTH ──────────────────────────────────────────────
router.post('/auth/register',         register);
router.post('/auth/login',            login);
router.get ('/auth/me',               authenticate, getMe);
router.put ('/auth/change-password',  authenticate, changePassword);

// ── TASKS ─────────────────────────────────────────────
router.get   ('/tasks/stats/summary',  authenticate, getStats);
router.get   ('/tasks',                authenticate, getAllTasks);
router.get   ('/tasks/:id',            authenticate, getTaskById);
router.post  ('/tasks',                authenticate, createTask);
router.put   ('/tasks/:id',            authenticate, updateTask);
router.delete('/tasks/:id',            authenticate, deleteTask);
router.post  ('/tasks/:id/comments',   authenticate, addComment);

// ── PROJECTS ──────────────────────────────────────────
router.get   ('/projects',     authenticate, getAllProjects);
router.get   ('/projects/:id', authenticate, getProjectById);
router.post  ('/projects',     authenticate, authorize('admin', 'manager'), createProject);
router.put   ('/projects/:id', authenticate, authorize('admin', 'manager'), updateProject);
router.delete('/projects/:id', authenticate, authorize('admin', 'manager'), deleteProject);

// ── USERS ─────────────────────────────────────────────
router.get   ('/users',     authenticate, authorize('admin', 'manager'), getAllUsers);
router.get   ('/users/:id', authenticate, getUserById);
router.put   ('/users/:id', authenticate, updateUser);
router.delete('/users/:id', authenticate, authorize('admin'), deleteUser);

module.exports = router;
