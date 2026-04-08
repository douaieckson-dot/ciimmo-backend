const Invoice = require('../models/Invoice');
const { authMiddleware } = require('../middleware/authMiddleware');

const express = require('express');
const router = express.Router();

router.use(authMiddleware);

// Create invoice (owner)
router.post('/', async (req, res) => {
  try {
    const { contractId, tenantId, amount, description, dueDate } = req.body;

    const invoice = await Invoice.create({
      contractId,
      ownerId: req.user.userId,
      tenantId,
      amount,
      description,
      dueDate
    });

    res.status(201).json({ success: true, invoice });
  } catch (error) {
    console.error('Create invoice error:', error);
    res.status(500).json({ success: false, error: 'Erreur' });
  }
});

// Get tenant invoices
router.get('/tenant', async (req, res) => {
  try {
    const invoices = await Invoice.findByTenant(req.user.userId);
    res.json({ success: true, invoices });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Erreur' });
  }
});

// Get owner invoices
router.get('/owner', async (req, res) => {
  try {
    const invoices = await Invoice.findByOwner(req.user.userId);
    res.json({ success: true, invoices });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Erreur' });
  }
});

// Mark as paid
router.put('/:id/pay', async (req, res) => {
  try {
    const { method, reference } = req.body;
    const invoice = await Invoice.markAsPaid(req.params.id, { method, reference });
    res.json({ success: true, invoice });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Erreur' });
  }
});

// Get pending invoices
router.get('/pending', async (req, res) => {
  try {
    const invoices = await Invoice.findPending();
    res.json({ success: true, invoices });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Erreur' });
  }
});

module.exports = router;
