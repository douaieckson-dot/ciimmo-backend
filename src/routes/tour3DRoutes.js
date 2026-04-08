const express = require('express');
const multer = require('multer');
const Tour3DController = require('../controllers/tour3DController');
const { authMiddleware } = require('../middleware/authMiddleware');

const router = express.Router();

const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }
});

router.get('/property/:propertyId', Tour3DController.getTour);

router.get('/my', authMiddleware, Tour3DController.getMyTours);

router.post(
  '/property/:propertyId/panorama',
  authMiddleware,
  upload.single('panorama'),
  Tour3DController.uploadPanorama
);

router.post(
  '/property/:propertyId/panoramas',
  authMiddleware,
  upload.array('panoramas', 20),
  Tour3DController.uploadMultiplePanoramas
);

router.post(
  '/property/:propertyId/matterport',
  authMiddleware,
  Tour3DController.setMatterport
);

router.post(
  '/property/:propertyId/model',
  authMiddleware,
  upload.single('model'),
  Tour3DController.uploadModel
);

router.delete('/:tourId/panorama/:panoramaIndex', authMiddleware, Tour3DController.deletePanorama);

router.delete('/:tourId', authMiddleware, Tour3DController.deleteTour);

module.exports = router;
