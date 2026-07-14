const express = require('express');
const router = express.Router();

const { authenticate, authorize } = require('../middleware/authMiddleware');
const { ensureMentorOwnsStudent } = require('../middleware/ownershipMiddleware');

const { getProfile, upsertProfile } = require('../controllers/studentProfileController');
const {
  getSemesterRecords, upsertSemesterRecord, getStudentAnalytics,
} = require('../controllers/semesterController');
const { getWellbeingLogs, addWellbeingLog } = require('../controllers/wellbeingController');
const { getNotes, addNote } = require('../controllers/mentorNotesController');
const {
  getMeetingLogs, addMeetingLog, addParentContactLog, getParentContactLogs,
} = require('../controllers/meetingController');

router.use(authenticate); // all student routes require login

// Profile (sensitive: parent/guardian info) - only mentor/admin can write, mentor/admin/self can read
router.get('/:studentId/profile', ensureMentorOwnsStudent, getProfile);
router.put('/:studentId/profile', authorize('mentor', 'admin'), ensureMentorOwnsStudent, upsertProfile);

// Semester records + analytics
router.get('/:studentId/semesters', ensureMentorOwnsStudent, getSemesterRecords);
router.post('/:studentId/semesters', authorize('mentor', 'admin'), ensureMentorOwnsStudent, upsertSemesterRecord);
router.get('/:studentId/analytics', ensureMentorOwnsStudent, getStudentAnalytics);

// Wellbeing
router.get('/:studentId/wellbeing', ensureMentorOwnsStudent, getWellbeingLogs);
router.post('/:studentId/wellbeing', ensureMentorOwnsStudent, addWellbeingLog);

// Mentor notes / decision log
router.get('/:studentId/notes', ensureMentorOwnsStudent, getNotes);
router.post('/:studentId/notes', authorize('mentor', 'admin'), ensureMentorOwnsStudent, addNote);

// Meeting logs
router.get('/:studentId/meetings', ensureMentorOwnsStudent, getMeetingLogs);
router.post('/:studentId/meetings', authorize('mentor', 'admin'), ensureMentorOwnsStudent, addMeetingLog);

// Parent/guardian contact logs
router.get('/:studentId/parent-contact', authorize('mentor', 'admin'), ensureMentorOwnsStudent, getParentContactLogs);
router.post('/:studentId/parent-contact', authorize('mentor', 'admin'), ensureMentorOwnsStudent, addParentContactLog);

module.exports = router;
