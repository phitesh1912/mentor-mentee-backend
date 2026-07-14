const express = require('express');
const router = express.Router();

const { authenticate, authorize } = require('../middleware/authMiddleware');
const { getCohortAnalytics } = require('../controllers/semesterController');
const { getCoverage, getAlerts } = require('../controllers/dashboardController');

router.use(authenticate, authorize('mentor', 'admin'));

router.get('/:mentorId/cohort-analytics', getCohortAnalytics);
router.get('/:mentorId/coverage', getCoverage);
router.get('/:mentorId/alerts', getAlerts);

module.exports = router;
