const pool = require('../config/db');

// GET /api/students/:studentId/notes
async function getNotes(req, res) {
  const { studentId } = req.params;
  try {
    const result = await pool.query(
      `SELECT mn.*, u.name AS mentor_name
       FROM mentor_notes mn
       JOIN users u ON u.id = mn.mentor_id
       WHERE mn.student_id = $1
       ORDER BY mn.created_at DESC`,
      [studentId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error fetching notes' });
  }
}

// POST /api/students/:studentId/notes
async function addNote(req, res) {
  const { studentId } = req.params;
  const { note, flag, follow_up_date } = req.body;
  const mentorId = req.user.id;

  if (!note) return res.status(400).json({ message: 'note is required' });

  try {
    const result = await pool.query(
      `INSERT INTO mentor_notes (mentor_id, student_id, note, flag, follow_up_date)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [mentorId, studentId, note, flag || 'none', follow_up_date || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error adding note' });
  }
}

// PATCH /api/notes/:noteId/resolve
async function resolveNote(req, res) {
  const { noteId } = req.params;
  try {
    const result = await pool.query(
      `UPDATE mentor_notes SET resolved = true WHERE id = $1 RETURNING *`,
      [noteId]
    );
    if (result.rows.length === 0) return res.status(404).json({ message: 'Note not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ message: 'Server error resolving note' });
  }
}

module.exports = { getNotes, addNote, resolveNote };
