const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { authMiddleware } = require('../middleware/authMiddleware');

const isAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Accès refusé' });
  }
  next();
};

router.get('/users', authMiddleware, isAdmin, adminController.getAllUsers);
router.get('/properties', authMiddleware, isAdmin, adminController.getAllProperties);
router.put('/properties/:id/verify', authMiddleware, isAdmin, adminController.verifyProperty);
router.get('/reservations', authMiddleware, isAdmin, adminController.getAllReservations);
router.get('/messages', authMiddleware, isAdmin, adminController.getAllMessages);

module.exports = router;
