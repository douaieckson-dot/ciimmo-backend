const User = require('../models/User');
const { authMiddleware } = require('../middleware/authMiddleware');
const bcrypt = require('bcryptjs');

const express = require('express');
const router = express.Router();

// Get user profile (public - by ID)
router.get('/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, error: 'Utilisateur non trouvé' });
    }
    delete user.password;
    res.json({ success: true, user });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Erreur' });
  }
});

// Update user profile (private)
router.put('/profile', authMiddleware, async (req, res) => {
  try {
    const { firstName, lastName, phone, avatar } = req.body;
    const user = await User.update(req.user.userId, { firstName, lastName, phone, avatar });
    delete user.password;
    res.json({ success: true, user });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Erreur' });
  }
});

// Change password
router.put('/change-password', authMiddleware, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user.userId);

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ success: false, error: 'Mot de passe incorrect' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await User.update(req.user.userId, { password: hashedPassword });

    res.json({ success: true, message: 'Mot de passe modifié' });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Erreur' });
  }
});

// Get all users (admin only)
router.get('/', authMiddleware, async (req, res) => {
  try {
    const users = await User.findAll();
    users.forEach(u => delete u.password);
    res.json({ success: true, users });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Erreur' });
  }
});

module.exports = router;
