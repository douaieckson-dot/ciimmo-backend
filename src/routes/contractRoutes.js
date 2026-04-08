const Contract = require('../models/Contract');
const { authMiddleware } = require('../middleware/authMiddleware');

const express = require('express');
const router = express.Router();

router.use(authMiddleware);

// Create contract
router.post('/', async (req, res) => {
  try {
    const { propertyId, tenantId, startDate, endDate, monthlyRent, deposit } = req.body;

    const contract = await Contract.create({
      propertyId,
      ownerId: req.user.userId,
      tenantId,
      startDate,
      endDate,
      monthlyRent,
      deposit,
      status: 'draft'
    });

    res.status(201).json({ success: true, contract });
  } catch (error) {
    console.error('Create contract error:', error);
    res.status(500).json({ success: false, error: 'Erreur lors de la création' });
  }
});

// Get tenant contracts
router.get('/tenant', async (req, res) => {
  try {
    const contracts = await Contract.findByTenant(req.user.userId);
    res.json({ success: true, contracts });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Erreur' });
  }
});

// Get owner contracts
router.get('/owner', async (req, res) => {
  try {
    const contracts = await Contract.findByOwner(req.user.userId);
    res.json({ success: true, contracts });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Erreur' });
  }
});

// Sign contract
router.put('/:id/sign', async (req, res) => {
  try {
    const { signature } = req.body;
    const contract = await Contract.sign(req.params.id, { signature });
    res.json({ success: true, contract });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Erreur' });
  }
});

// Terminate contract
router.put('/:id/terminate', async (req, res) => {
  try {
    const { reason } = req.body;
    await Contract.terminate(req.params.id, reason);
    res.json({ success: true, message: 'Contrat résilié' });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Erreur' });
  }
});

module.exports = router;
