const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/authMiddleware');
const { resolveNote } = require('../controllers/mentorNotesController');

router.patch('/:noteId/resolve', authenticate, authorize('mentor', 'admin'), resolveNote);

module.exports = router;
