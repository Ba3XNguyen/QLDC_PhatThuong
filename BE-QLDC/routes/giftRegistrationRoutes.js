const express = require('express');
const router = express.Router();
const giftEventController = require('../controllers/giftEventController');
const { authenticate, isLeader, isCitizen } = require('../middleware/auth');

// Routes cho quản lý đăng ký
router.get('/my', authenticate, isCitizen, giftEventController.getMyRegistrations);
router.delete('/:id', authenticate, isCitizen, giftEventController.cancelRegistration);
router.post('/:id/mark-received', authenticate, isLeader, giftEventController.markAsReceived);

module.exports = router;