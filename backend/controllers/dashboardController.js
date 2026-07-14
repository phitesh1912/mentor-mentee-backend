const pool = require('../config/db');

// GET /api/mentors/:mentorId/coverage
// Shows how "in touch" the mentor is with each mentee, oldest-contact-first.
// This is the core engagement-nudge feature.
async function getCoverage(req, res) {
  const { mentorId } = req.params;

  try {
    const result = await pool.query(
      `SELECT
         u.id AS student_id,
         u.name,
         ms.check_in_frequency_days,
         last_meeting.last_contact,
         CASE
           WHEN last_meeting.last_contact IS NULL THEN true
           WHEN last_meeting.last_contact < NOW() - (ms.check_in_frequency_days || ' days')::interval THEN true
           ELSE false
         END AS overdue,
         COALESCE(
           EXTRACT(DAY FROM NOW() - last_meeting.last_contact)::int,
           NULL
         ) AS days_since_contact
       FROM mentor_student ms
       JOIN users u ON u.id = ms.student_id
       LEFT JOIN LATERAL (
         SELECT MAX(meeting_date) AS last_contact
         FROM meeting_logs
         WHERE mentor_id = ms.mentor_id AND student_id = ms.student_id
       ) last_meeting ON true
       WHERE ms.mentor_id = $1
       ORDER BY last_meeting.last_contact ASC NULLS FIRST`,
      [mentorId]
    );

    const rows = result.rows;
    const totalMentees = rows.length;
    const contactedRecently = rows.filter((r) => !r.overdue).length;
    const coveragePct = totalMentees > 0 ? ((contactedRecently / totalMentees) * 100).toFixed(1) : '0';

    res.json({
      total_mentees: totalMentees,
      contacted_within_cadence: contactedRecently,
      overdue_count: totalMentees - contactedRecently,
      coverage_pct: coveragePct,
      students: rows,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error computing coverage' });
  }
}

// GET /api/mentors/:mentorId/alerts
// Combines academic dips + overdue contact + unresolved at_risk flags into one feed
async function getAlerts(req, res) {
  const { mentorId } = req.params;
  try {
    const atRiskNotes = await pool.query(
      `SELECT mn.*, u.name AS student_name
       FROM mentor_notes mn
       JOIN users u ON u.id = mn.student_id
       WHERE mn.mentor_id = $1 AND mn.flag = 'at_risk' AND mn.resolved = false
       ORDER BY mn.created_at DESC`,
      [mentorId]
    );

    const overdueFollowUps = await pool.query(
      `SELECT mn.*, u.name AS student_name
       FROM mentor_notes mn
       JOIN users u ON u.id = mn.student_id
       WHERE mn.mentor_id = $1 AND mn.follow_up_date < CURRENT_DATE AND mn.resolved = false
       ORDER BY mn.follow_up_date ASC`,
      [mentorId]
    );

    res.json({
      at_risk_students: atRiskNotes.rows,
      overdue_follow_ups: overdueFollowUps.rows,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error fetching alerts' });
  }
}

module.exports = { getCoverage, getAlerts };
