const pool = require('../config/db');

// GET /api/students/:studentId/semesters - all semester records, ordered
async function getSemesterRecords(req, res) {
  const { studentId } = req.params;
  try {
    const result = await pool.query(
      `SELECT * FROM semester_records WHERE student_id = $1 ORDER BY semester_no ASC`,
      [studentId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error fetching semester records' });
  }
}

// POST /api/students/:studentId/semesters - add/update a semester record
async function upsertSemesterRecord(req, res) {
  const { studentId } = req.params;
  const { semester_no, sgpa, cgpa, attendance_pct, backlogs, remarks } = req.body;

  if (!semester_no) return res.status(400).json({ message: 'semester_no is required' });

  try {
    const result = await pool.query(
      `INSERT INTO semester_records (student_id, semester_no, sgpa, cgpa, attendance_pct, backlogs, remarks)
       VALUES ($1,$2,$3,$4,$5,$6,$7)
       ON CONFLICT (student_id, semester_no) DO UPDATE SET
         sgpa = EXCLUDED.sgpa,
         cgpa = EXCLUDED.cgpa,
         attendance_pct = EXCLUDED.attendance_pct,
         backlogs = EXCLUDED.backlogs,
         remarks = EXCLUDED.remarks
       RETURNING *`,
      [studentId, semester_no, sgpa, cgpa, attendance_pct, backlogs || 0, remarks || null]
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error saving semester record' });
  }
}

// GET /api/students/:studentId/analytics - trend + stats for one student
async function getStudentAnalytics(req, res) {
  const { studentId } = req.params;
  try {
    const semesters = await pool.query(
      `SELECT semester_no, sgpa, cgpa, attendance_pct, backlogs
       FROM semester_records WHERE student_id = $1 ORDER BY semester_no ASC`,
      [studentId]
    );
    const rows = semesters.rows;

    if (rows.length === 0) {
      return res.json({ semesters: [], trend: null, message: 'No semester data yet' });
    }

    // SGPA trend: compare last two semesters
    let sgpaTrend = 'stable';
    if (rows.length >= 2) {
      const last = parseFloat(rows[rows.length - 1].sgpa);
      const prev = parseFloat(rows[rows.length - 2].sgpa);
      if (last > prev) sgpaTrend = 'improving';
      else if (last < prev) sgpaTrend = 'declining';
    }

    // Simple average attendance across semesters
    const avgAttendance =
      rows.reduce((sum, r) => sum + (parseFloat(r.attendance_pct) || 0), 0) / rows.length;

    const latestCgpa = rows[rows.length - 1].cgpa;
    const totalBacklogs = rows.reduce((sum, r) => sum + (r.backlogs || 0), 0);

    res.json({
      semesters: rows,
      trend: sgpaTrend,
      avg_attendance: avgAttendance.toFixed(2),
      latest_cgpa: latestCgpa,
      total_backlogs: totalBacklogs,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error computing analytics' });
  }
}

// GET /api/mentors/:mentorId/cohort-analytics - aggregate stats across all mentees
async function getCohortAnalytics(req, res) {
  const { mentorId } = req.params;
  try {
    const result = await pool.query(
      `SELECT u.id AS student_id, u.name,
              sr.semester_no, sr.cgpa, sr.attendance_pct, sr.backlogs
       FROM mentor_student ms
       JOIN users u ON u.id = ms.student_id
       LEFT JOIN LATERAL (
         SELECT * FROM semester_records
         WHERE student_id = u.id
         ORDER BY semester_no DESC LIMIT 1
       ) sr ON true
       WHERE ms.mentor_id = $1`,
      [mentorId]
    );

    const rows = result.rows;
    const validCgpas = rows.filter((r) => r.cgpa != null).map((r) => parseFloat(r.cgpa));
    const cohortAvgCgpa = validCgpas.length
      ? (validCgpas.reduce((a, b) => a + b, 0) / validCgpas.length).toFixed(2)
      : null;

    const atRiskCount = rows.filter(
      (r) => (r.cgpa != null && parseFloat(r.cgpa) < 6.0) || (r.attendance_pct != null && parseFloat(r.attendance_pct) < 75)
    ).length;

    res.json({
      total_mentees: rows.length,
      cohort_avg_cgpa: cohortAvgCgpa,
      at_risk_count: atRiskCount,
      students: rows,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error computing cohort analytics' });
  }
}

module.exports = { getSemesterRecords, upsertSemesterRecord, getStudentAnalytics, getCohortAnalytics };
