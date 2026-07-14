const pool = require('../config/db');

// Ensures the logged-in mentor is actually assigned to the :studentId in the route.
// Admins bypass this check. Students can only access their own record.
async function ensureMentorOwnsStudent(req, res, next) {
  const { role, id: userId } = req.user;
  const studentId = parseInt(req.params.studentId || req.body.student_id, 10);

  if (!studentId) {
    return res.status(400).json({ message: 'student_id is required' });
  }

  if (role === 'admin') return next();

  if (role === 'student') {
    if (userId !== studentId) {
      return res.status(403).json({ message: 'Students can only access their own data' });
    }
    return next();
  }

  if (role === 'mentor') {
    try {
      const result = await pool.query(
        'SELECT 1 FROM mentor_student WHERE mentor_id = $1 AND student_id = $2',
        [userId, studentId]
      );
      if (result.rows.length === 0) {
        return res.status(403).json({ message: 'This student is not assigned to you' });
      }
      return next();
    } catch (err) {
      return res.status(500).json({ message: 'Server error checking mentor-student link' });
    }
  }

  return res.status(403).json({ message: 'Access denied' });
}

module.exports = { ensureMentorOwnsStudent };
