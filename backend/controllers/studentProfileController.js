const pool = require('../config/db');

// GET /api/students/:studentId/profile
async function getProfile(req, res) {
  const { studentId } = req.params;
  try {
    const result = await pool.query(
      `SELECT sp.*, u.name, u.email, u.department
       FROM student_profile sp
       JOIN users u ON u.id = sp.student_id
       WHERE sp.student_id = $1`,
      [studentId]
    );
    if (result.rows.length === 0) return res.status(404).json({ message: 'Profile not found' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error fetching profile' });
  }
}

// PUT /api/students/:studentId/profile  (mentor or admin only, enforced in route)
async function upsertProfile(req, res) {
  const { studentId } = req.params;
  const {
    roll_number, dob, blood_group, address, phone,
    parent_name, parent_phone, parent_email, parent_occupation,
    guardian_name, guardian_phone, guardian_relation,
    emergency_contact_name, emergency_contact_phone,
  } = req.body;

  try {
    const result = await pool.query(
      `INSERT INTO student_profile (
         student_id, roll_number, dob, blood_group, address, phone,
         parent_name, parent_phone, parent_email, parent_occupation,
         guardian_name, guardian_phone, guardian_relation,
         emergency_contact_name, emergency_contact_phone, updated_at
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15, NOW())
       ON CONFLICT (student_id) DO UPDATE SET
         roll_number = EXCLUDED.roll_number,
         dob = EXCLUDED.dob,
         blood_group = EXCLUDED.blood_group,
         address = EXCLUDED.address,
         phone = EXCLUDED.phone,
         parent_name = EXCLUDED.parent_name,
         parent_phone = EXCLUDED.parent_phone,
         parent_email = EXCLUDED.parent_email,
         parent_occupation = EXCLUDED.parent_occupation,
         guardian_name = EXCLUDED.guardian_name,
         guardian_phone = EXCLUDED.guardian_phone,
         guardian_relation = EXCLUDED.guardian_relation,
         emergency_contact_name = EXCLUDED.emergency_contact_name,
         emergency_contact_phone = EXCLUDED.emergency_contact_phone,
         updated_at = NOW()
       RETURNING *`,
      [studentId, roll_number, dob, blood_group, address, phone,
       parent_name, parent_phone, parent_email, parent_occupation,
       guardian_name, guardian_phone, guardian_relation,
       emergency_contact_name, emergency_contact_phone]
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error saving profile' });
  }
}

module.exports = { getProfile, upsertProfile };
