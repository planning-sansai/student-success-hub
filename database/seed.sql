SET NAMES utf8mb4;
USE student_success_hub;

INSERT INTO subject_groups (name, color, sort_order) VALUES
('ภาษาไทย', '#9b5c70', 1), ('คณิตศาสตร์', '#437f9d', 2),
('วิทยาศาสตร์และเทคโนโลยี', '#2f806f', 3), ('สังคมศึกษา ศาสนา และวัฒนธรรม', '#ad7443', 4),
('สุขศึกษาและพลศึกษา', '#6e79a8', 5), ('ศิลปะ', '#a25d9a', 6),
('การงานอาชีพ', '#71864c', 7), ('ภาษาต่างประเทศ', '#b05a4e', 8)
ON DUPLICATE KEY UPDATE color = VALUES(color), sort_order = VALUES(sort_order), is_active = TRUE;

-- บัญชีชั่วคราวสำหรับพัฒนา รหัสผ่านจริงจะเพิ่มเมื่อเริ่มระบบเข้าสู่ระบบ
INSERT INTO users (subject_group_id, full_name, username, password_hash, role)
SELECT id, 'ครูผู้ใช้งานตัวอย่าง', 'demo.teacher', 'LOGIN_NOT_ENABLED', 'teacher'
FROM subject_groups WHERE name = 'วิทยาศาสตร์และเทคโนโลยี'
ON DUPLICATE KEY UPDATE full_name = VALUES(full_name), subject_group_id = VALUES(subject_group_id);

INSERT INTO competitions
(subject_group_id, owner_id, title, category, competition_level, organizer, venue, competition_date, start_time, end_time, teacher_in_charge, grade_level, status)
SELECT s.id, u.id, 'การแข่งขันโครงงานวิทยาศาสตร์', 'โครงงาน', 'ระดับเขตพื้นที่',
       'สำนักงานเขตพื้นที่การศึกษา', 'ศูนย์วิทยาศาสตร์จังหวัด', DATE_ADD(CURRENT_DATE, INTERVAL 8 DAY),
       '09:00:00', '15:30:00', 'ครูศิริพร ใจดี', 'มัธยมศึกษาตอนต้น', 'upcoming'
FROM subject_groups s CROSS JOIN users u
WHERE s.name = 'วิทยาศาสตร์และเทคโนโลยี' AND u.username = 'demo.teacher'
  AND NOT EXISTS (SELECT 1 FROM competitions WHERE title = 'การแข่งขันโครงงานวิทยาศาสตร์');

INSERT INTO competitions
(subject_group_id, owner_id, title, category, competition_level, organizer, venue, competition_date, start_time, teacher_in_charge, grade_level, status)
SELECT s.id, u.id, 'English Speech Contest', 'พูดสุนทรพจน์', 'ระดับจังหวัด',
       'เครือข่ายโรงเรียน', 'โรงเรียนประจำจังหวัด', DATE_ADD(CURRENT_DATE, INTERVAL 18 DAY),
       '08:30:00', 'ครูวราภรณ์ พูนสุข', 'มัธยมศึกษาตอนปลาย', 'upcoming'
FROM subject_groups s CROSS JOIN users u
WHERE s.name = 'ภาษาต่างประเทศ' AND u.username = 'demo.teacher'
  AND NOT EXISTS (SELECT 1 FROM competitions WHERE title = 'English Speech Contest');

INSERT INTO competitions
(subject_group_id, owner_id, title, category, competition_level, organizer, venue, competition_date, start_time, teacher_in_charge, grade_level, status)
SELECT s.id, u.id, 'การแข่งขันคิดเลขเร็ว', 'ทักษะวิชาการ', 'ระดับเขตพื้นที่',
       'สำนักงานเขตพื้นที่การศึกษา', 'หอประชุมกลาง', DATE_ADD(CURRENT_DATE, INTERVAL 34 DAY),
       '09:00:00', 'ครูธนกฤต ชูศรี', 'มัธยมศึกษาตอนต้น', 'upcoming'
FROM subject_groups s CROSS JOIN users u
WHERE s.name = 'คณิตศาสตร์' AND u.username = 'demo.teacher'
  AND NOT EXISTS (SELECT 1 FROM competitions WHERE title = 'การแข่งขันคิดเลขเร็ว');
