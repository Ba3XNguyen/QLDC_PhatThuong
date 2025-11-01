const express = require('express');
const router = express.Router();
const giftEventController = require('../controllers/giftEventController');
const { authenticate, isLeader, isCitizen } = require('../middleware/auth');

// Routes cho TỔ TRƯỞNG
router.post('/', authenticate, isLeader, giftEventController.createEvent);
router.get('/', authenticate, giftEventController.getAllEvents);
router.get('/:id', authenticate, giftEventController.getEventById);
router.patch('/:id', authenticate, isLeader, giftEventController.updateEvent);
router.post('/:id/close', authenticate, isLeader, giftEventController.closeEvent);
router.delete('/:id', authenticate, isLeader, giftEventController.deleteEvent);
router.get('/:id/registrations', authenticate, isLeader, giftEventController.getEventRegistrations);
router.get('/:id/stats', authenticate, isLeader, giftEventController.getEventStats);
router.post('/:id/notify', authenticate, isLeader, giftEventController.notifyEligibleCitizens);
router.get('/:id/export', authenticate, isLeader, giftEventController.exportRegistrations);

// Routes cho CÔNG DÂN
router.post('/:id/register', authenticate, isCitizen, giftEventController.registerForEvent);

module.exports = router;