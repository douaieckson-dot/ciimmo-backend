const AuthController = require('../controllers/authController');
const { authMiddleware } = require('../middleware/authMiddleware');

const express = require('express');
const router = express.Router();

// Public routes
router.post('/register', AuthController.register);
router.post('/login', AuthController.login);
router.post('/login/phone', AuthController.loginWithPhone);
router.post('/forgot-password', AuthController.forgotPassword);

// Protected routes
router.post('/logout', authMiddleware, AuthController.logout);
router.get('/me', authMiddleware, AuthController.getCurrentUser);
router.post('/change-password', authMiddleware, AuthController.changePassword);

module.exports = router;
