const pool = require('../config/db');

// GET /api/students/:studentId/wellbeing
async function getWellbeingLogs(req, res) {
  const { studentId } = req.params;
  try {
    const result = await pool.query(
      `SELECT wl.*, u.name AS logged_by_name
       FROM wellbeing_logs wl
       JOIN users u ON u.id = wl.logged_by
       WHERE wl.student_id = $1
       ORDER BY wl.created_at DESC`,
      [studentId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error fetching wellbeing logs' });
  }
}

// POST /api/students/:studentId/wellbeing
async function addWellbeingLog(req, res) {
  const { studentId } = req.params;
  const { mood_score, stress_score, sleep_hours, notes, is_private } = req.body;
  const loggedBy = req.user.id;

  try {
    const result = await pool.query(
      `INSERT INTO wellbeing_logs (student_id, logged_by, mood_score, stress_score, sleep_hours, notes, is_private)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [studentId, loggedBy, mood_score, stress_score, sleep_hours, notes || null, is_private !== false]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error adding wellbeing log' });
  }
}

module.exports = { getWellbeingLogs, addWellbeingLog };
