const pool = require('../config/db');

// GET /api/students/:studentId/meetings
async function getMeetingLogs(req, res) {
  const { studentId } = req.params;
  try {
    const result = await pool.query(
      `SELECT ml.*, u.name AS mentor_name
       FROM meeting_logs ml
       JOIN users u ON u.id = ml.mentor_id
       WHERE ml.student_id = $1
       ORDER BY ml.meeting_date DESC`,
      [studentId]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: 'Server error fetching meeting logs' });
  }
}

// POST /api/students/:studentId/meetings
async function addMeetingLog(req, res) {
  const { studentId } = req.params;
  const { mode, duration_minutes, summary, next_action, meeting_date } = req.body;
  const mentorId = req.user.id;

  try {
    const result = await pool.query(
      `INSERT INTO meeting_logs (mentor_id, student_id, mode, duration_minutes, summary, next_action, meeting_date)
       VALUES ($1,$2,$3,$4,$5,$6, COALESCE($7, NOW())) RETURNING *`,
      [mentorId, studentId, mode, duration_minutes || null, summary || null, next_action || null, meeting_date || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error adding meeting log' });
  }
}

// POST /api/students/:studentId/parent-contact
async function addParentContactLog(req, res) {
  const { studentId } = req.params;
  const { contact_mode, reason, summary, contacted_at } = req.body;
  const mentorId = req.user.id;

  try {
    const result = await pool.query(
      `INSERT INTO parent_contact_logs (mentor_id, student_id, contact_mode, reason, summary, contacted_at)
       VALUES ($1,$2,$3,$4,$5, COALESCE($6, NOW())) RETURNING *`,
      [mentorId, studentId, contact_mode, reason || null, summary || null, contacted_at || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error adding parent contact log' });
  }
}

// GET /api/students/:studentId/parent-contact
async function getParentContactLogs(req, res) {
  const { studentId } = req.params;
  try {
    const result = await pool.query(
      `SELECT pcl.*, u.name AS mentor_name
       FROM parent_contact_logs pcl
       JOIN users u ON u.id = pcl.mentor_id
       WHERE pcl.student_id = $1
       ORDER BY pcl.contacted_at DESC`,
      [studentId]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: 'Server error fetching parent contact logs' });
  }
}

module.exports = { getMeetingLogs, addMeetingLog, addParentContactLog, getParentContactLogs };
