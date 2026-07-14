const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { authenticate, authorize } = require('../middleware/authMiddleware');

router.use(authenticate, authorize('admin'));

// POST /api/assignments - link a mentor to a student
router.post('/', async (req, res) => {
  const { mentor_id, student_id, check_in_frequency_days } = req.body;
  if (!mentor_id || !student_id) {
    return res.status(400).json({ message: 'mentor_id and student_id are required' });
  }
  try {
    const result = await pool.query(
      `INSERT INTO mentor_student (mentor_id, student_id, check_in_frequency_days)
       VALUES ($1, $2, $3)
       ON CONFLICT (mentor_id, student_id) DO UPDATE SET check_in_frequency_days = EXCLUDED.check_in_frequency_days
       RETURNING *`,
      [mentor_id, student_id, check_in_frequency_days || 30]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error creating assignment' });
  }
});

// GET /api/assignments - list all mentor-student pairs
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT ms.*, m.name AS mentor_name, s.name AS student_name
       FROM mentor_student ms
       JOIN users m ON m.id = ms.mentor_id
       JOIN users s ON s.id = ms.student_id
       ORDER BY ms.assigned_at DESC`
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: 'Server error fetching assignments' });
  }
});

module.exports = router;
