const express = require('express');
const ReservationController = require('../controllers/reservationController');
const { authMiddleware } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/', authMiddleware, ReservationController.create);

router.get('/my', authMiddleware, ReservationController.getMyReservations);

router.get('/owner', authMiddleware, ReservationController.getOwnerReservations);

router.get('/property/:propertyId', authMiddleware, ReservationController.getPropertyReservations);

router.get('/slots', ReservationController.getAvailableSlots);

router.get('/stats', authMiddleware, ReservationController.getStats);

router.put('/:id/confirm', authMiddleware, ReservationController.confirm);

router.put('/:id/cancel', authMiddleware, ReservationController.cancel);

router.put('/:id/complete', authMiddleware, ReservationController.complete);

module.exports = router;
