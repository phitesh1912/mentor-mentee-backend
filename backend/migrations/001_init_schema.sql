-- ============================================================
-- Mentor-Mentee Management System - Core Schema
-- ============================================================

-- Users: mentors, students, admins
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('mentor', 'student', 'admin')),
    department VARCHAR(100),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Mentor <-> Student assignment
CREATE TABLE IF NOT EXISTS mentor_student (
    id SERIAL PRIMARY KEY,
    mentor_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    assigned_at TIMESTAMP DEFAULT NOW(),
    check_in_frequency_days INTEGER DEFAULT 30, -- configurable per student; lower for at-risk
    UNIQUE(mentor_id, student_id)
);

-- Sensitive personal / family info -- mentor & admin read-only access, never exposed to student-facing generic views
CREATE TABLE IF NOT EXISTS student_profile (
    student_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    roll_number VARCHAR(50) UNIQUE,
    dob DATE,
    blood_group VARCHAR(5),
    address TEXT,
    phone VARCHAR(20),

    parent_name VARCHAR(150),
    parent_phone VARCHAR(20),
    parent_email VARCHAR(150),
    parent_occupation VARCHAR(150),

    guardian_name VARCHAR(150),
    guardian_phone VARCHAR(20),
    guardian_relation VARCHAR(50),

    emergency_contact_name VARCHAR(150),
    emergency_contact_phone VARCHAR(20),

    updated_at TIMESTAMP DEFAULT NOW()
);

-- Semester-wise academic records
CREATE TABLE IF NOT EXISTS semester_records (
    id SERIAL PRIMARY KEY,
    student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    semester_no INTEGER NOT NULL CHECK (semester_no BETWEEN 1 AND 8),
    sgpa NUMERIC(4,2),
    cgpa NUMERIC(4,2),
    attendance_pct NUMERIC(5,2),
    backlogs INTEGER DEFAULT 0,
    remarks TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(student_id, semester_no)
);

-- Subject-wise marks within a semester
CREATE TABLE IF NOT EXISTS subject_marks (
    id SERIAL PRIMARY KEY,
    semester_record_id INTEGER NOT NULL REFERENCES semester_records(id) ON DELETE CASCADE,
    subject_name VARCHAR(150) NOT NULL,
    marks_obtained NUMERIC(6,2),
    max_marks NUMERIC(6,2) DEFAULT 100,
    grade VARCHAR(5)
);

-- Wellbeing check-ins (self-reported or mentor-logged)
CREATE TABLE IF NOT EXISTS wellbeing_logs (
    id SERIAL PRIMARY KEY,
    student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    logged_by INTEGER NOT NULL REFERENCES users(id), -- mentor or student themself
    mood_score INTEGER CHECK (mood_score BETWEEN 1 AND 5),
    stress_score INTEGER CHECK (stress_score BETWEEN 1 AND 5),
    sleep_hours NUMERIC(3,1),
    notes TEXT,
    is_private BOOLEAN DEFAULT true, -- visible only to assigned mentor + student
    created_at TIMESTAMP DEFAULT NOW()
);

-- Mentor notes / decision log / at-risk flagging
CREATE TABLE IF NOT EXISTS mentor_notes (
    id SERIAL PRIMARY KEY,
    mentor_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    note TEXT NOT NULL,
    flag VARCHAR(20) DEFAULT 'none' CHECK (flag IN ('none', 'watch', 'at_risk')),
    follow_up_date DATE,
    resolved BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Meeting / interaction log -- the "engagement" audit trail
CREATE TABLE IF NOT EXISTS meeting_logs (
    id SERIAL PRIMARY KEY,
    mentor_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    mode VARCHAR(20) CHECK (mode IN ('in_person', 'call', 'video', 'chat', 'email')),
    duration_minutes INTEGER,
    summary TEXT,
    next_action TEXT,
    meeting_date TIMESTAMP DEFAULT NOW()
);

-- Parent/guardian contact log -- separate from student meetings
CREATE TABLE IF NOT EXISTS parent_contact_logs (
    id SERIAL PRIMARY KEY,
    mentor_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    contact_mode VARCHAR(20) CHECK (contact_mode IN ('call', 'in_person', 'email', 'message')),
    reason TEXT,
    summary TEXT,
    contacted_at TIMESTAMP DEFAULT NOW()
);

-- Indexes for common lookups / analytics queries
CREATE INDEX IF NOT EXISTS idx_semester_records_student ON semester_records(student_id);
CREATE INDEX IF NOT EXISTS idx_wellbeing_logs_student ON wellbeing_logs(student_id);
CREATE INDEX IF NOT EXISTS idx_mentor_notes_student ON mentor_notes(student_id);
CREATE INDEX IF NOT EXISTS idx_mentor_notes_flag ON mentor_notes(flag) WHERE resolved = false;
CREATE INDEX IF NOT EXISTS idx_meeting_logs_mentor_student ON meeting_logs(mentor_id, student_id);
CREATE INDEX IF NOT EXISTS idx_mentor_student_mentor ON mentor_student(mentor_id);
