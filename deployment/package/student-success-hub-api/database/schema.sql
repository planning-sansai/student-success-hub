CREATE DATABASE IF NOT EXISTS student_success_hub CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE student_success_hub;

CREATE TABLE IF NOT EXISTS subject_groups (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL UNIQUE,
  color CHAR(7) NOT NULL DEFAULT '#7039FF',
  sort_order SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

INSERT IGNORE INTO subject_groups (name,color,sort_order) VALUES
 ('กลุ่มส่งเสริมการศึกษา','#7039FF',1),('กลุ่มสาระการเรียนรู้ภาษาไทย','#4EB0FF',2),('กลุ่มสาระการเรียนรู้คณิตศาสตร์','#4EB0FF',3),
 ('กลุ่มสาระการเรียนรู้สุขศึกษาและพลศึกษา','#7039FF',4),('กลุ่มสาระการเรียนรู้สังคมศึกษา ศาสนา และวัฒนธรรม','#4EB0FF',5),
 ('กลุ่มสาระการเรียนรู้การงานอาชีพ','#AFC3FF',6),('กลุ่มสาระการเรียนรู้วิทยาศาสตร์และเทคโนโลยี','#7039FF',7),
 ('กลุ่มสาระการเรียนรู้ศิลปะ','#4EB0FF',8),('กลุ่มสาระการเรียนรู้ภาษาต่างประเทศ','#AFC3FF',9);

CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  subject_group_id BIGINT UNSIGNED NULL,
  full_name VARCHAR(180) NOT NULL,
  username VARCHAR(80) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('teacher','subject_head','academic','admin') NOT NULL DEFAULT 'teacher',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  must_change_password TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_users_subject FOREIGN KEY (subject_group_id) REFERENCES subject_groups(id) ON DELETE SET NULL
) ENGINE=InnoDB;

INSERT INTO users (id,subject_group_id,full_name,username,password_hash,role,is_active) VALUES
 (1,(SELECT id FROM subject_groups WHERE sort_order=1),'ผู้รับผิดชอบกลุ่มส่งเสริมการศึกษา','education','$2y$10$jep5pYyiO4NeYdH2SktJ..DyKAJSP86kbvX.z1iHskmToiMBGwjYu','subject_head',1),
 (2,(SELECT id FROM subject_groups WHERE sort_order=2),'ผู้รับผิดชอบกลุ่มสาระภาษาไทย','thai','$2y$10$jep5pYyiO4NeYdH2SktJ..DyKAJSP86kbvX.z1iHskmToiMBGwjYu','subject_head',1),
 (3,(SELECT id FROM subject_groups WHERE sort_order=3),'ผู้รับผิดชอบกลุ่มสาระคณิตศาสตร์','math','$2y$10$jep5pYyiO4NeYdH2SktJ..DyKAJSP86kbvX.z1iHskmToiMBGwjYu','subject_head',1),
 (4,(SELECT id FROM subject_groups WHERE sort_order=4),'ผู้รับผิดชอบกลุ่มสาระสุขศึกษาและพลศึกษา','health','$2y$10$jep5pYyiO4NeYdH2SktJ..DyKAJSP86kbvX.z1iHskmToiMBGwjYu','subject_head',1),
 (5,(SELECT id FROM subject_groups WHERE sort_order=5),'ผู้รับผิดชอบกลุ่มสาระสังคมศึกษา','social','$2y$10$jep5pYyiO4NeYdH2SktJ..DyKAJSP86kbvX.z1iHskmToiMBGwjYu','subject_head',1),
 (6,(SELECT id FROM subject_groups WHERE sort_order=6),'ผู้รับผิดชอบกลุ่มสาระการงานอาชีพ','career','$2y$10$jep5pYyiO4NeYdH2SktJ..DyKAJSP86kbvX.z1iHskmToiMBGwjYu','subject_head',1),
 (7,(SELECT id FROM subject_groups WHERE sort_order=7),'ผู้รับผิดชอบกลุ่มสาระวิทยาศาสตร์และเทคโนโลยี','science','$2y$10$jep5pYyiO4NeYdH2SktJ..DyKAJSP86kbvX.z1iHskmToiMBGwjYu','subject_head',1),
 (8,(SELECT id FROM subject_groups WHERE sort_order=8),'ผู้รับผิดชอบกลุ่มสาระศิลปะ','art','$2y$10$jep5pYyiO4NeYdH2SktJ..DyKAJSP86kbvX.z1iHskmToiMBGwjYu','subject_head',1),
 (9,(SELECT id FROM subject_groups WHERE sort_order=9),'ผู้รับผิดชอบกลุ่มสาระภาษาต่างประเทศ','foreign','$2y$10$jep5pYyiO4NeYdH2SktJ..DyKAJSP86kbvX.z1iHskmToiMBGwjYu','subject_head',1),
 (10,NULL,'ผู้ดูแลระบบ','admin','$2y$10$jep5pYyiO4NeYdH2SktJ..DyKAJSP86kbvX.z1iHskmToiMBGwjYu','admin',1)
ON DUPLICATE KEY UPDATE subject_group_id=VALUES(subject_group_id),full_name=VALUES(full_name),username=VALUES(username),password_hash=VALUES(password_hash),role=VALUES(role),is_active=1;

CREATE TABLE IF NOT EXISTS competitions (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  subject_group_id BIGINT UNSIGNED NOT NULL,
  owner_id BIGINT UNSIGNED NOT NULL DEFAULT 1,
  title VARCHAR(255) NOT NULL,
  category VARCHAR(150) NOT NULL,
  competition_level VARCHAR(100) NOT NULL,
  organizer VARCHAR(200) NOT NULL,
  venue VARCHAR(255) NOT NULL,
  competition_date DATE NOT NULL,
  start_date DATE NULL,
  end_date DATE NULL,
  start_time TIME NULL,
  end_time TIME NULL,
  teacher_in_charge VARCHAR(255) NOT NULL,
  status ENUM('upcoming','completed','cancelled') NOT NULL DEFAULT 'upcoming',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_competition_date (competition_date),
  INDEX idx_competition_subject (subject_group_id),
  CONSTRAINT fk_competitions_owner FOREIGN KEY (owner_id) REFERENCES users(id),
  CONSTRAINT fk_competitions_subject FOREIGN KEY (subject_group_id) REFERENCES subject_groups(id)
) ENGINE=InnoDB;

ALTER TABLE competitions ADD COLUMN IF NOT EXISTS start_date DATE NULL AFTER competition_date;
ALTER TABLE competitions ADD COLUMN IF NOT EXISTS end_date DATE NULL AFTER start_date;
UPDATE competitions SET start_date=competition_date WHERE start_date IS NULL;
UPDATE competitions SET end_date=competition_date WHERE end_date IS NULL;

CREATE TABLE IF NOT EXISTS achievements (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  competition_id BIGINT UNSIGNED NOT NULL UNIQUE,
  recorded_by BIGINT UNSIGNED NOT NULL DEFAULT 1,
  result_type ENUM('participated','award') NOT NULL,
  award_name VARCHAR(255) NULL,
  rank_name VARCHAR(150) NULL,
  requested_budget DECIMAL(12,2) NOT NULL DEFAULT 0,
  actual_budget DECIMAL(12,2) NOT NULL DEFAULT 0,
  suggestions TEXT NULL,
  recorded_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_achievements_competition FOREIGN KEY (competition_id) REFERENCES competitions(id) ON DELETE CASCADE,
  CONSTRAINT fk_achievements_user FOREIGN KEY (recorded_by) REFERENCES users(id)
) ENGINE=InnoDB;

ALTER TABLE achievements ADD COLUMN IF NOT EXISTS requested_budget DECIMAL(12,2) NOT NULL DEFAULT 0 AFTER rank_name;
ALTER TABLE achievements ADD COLUMN IF NOT EXISTS actual_budget DECIMAL(12,2) NOT NULL DEFAULT 0 AFTER requested_budget;
ALTER TABLE achievements ADD COLUMN IF NOT EXISTS suggestions TEXT NULL AFTER actual_budget;
ALTER TABLE achievements ADD COLUMN IF NOT EXISTS recorded_at DATETIME NULL AFTER suggestions;
UPDATE achievements SET recorded_at=created_at WHERE recorded_at IS NULL;
ALTER TABLE achievements MODIFY recorded_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE achievements MODIFY recorded_by BIGINT UNSIGNED NOT NULL DEFAULT 1;

CREATE TABLE IF NOT EXISTS achievement_files (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  achievement_id BIGINT UNSIGNED NOT NULL,
  original_name VARCHAR(255) NOT NULL,
  stored_name VARCHAR(255) NOT NULL UNIQUE,
  mime_type VARCHAR(100) NOT NULL,
  file_size BIGINT UNSIGNED NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_achievement_files_achievement FOREIGN KEY (achievement_id) REFERENCES achievements(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS auth_tokens (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  token_hash CHAR(64) NOT NULL UNIQUE,
  expires_at DATETIME NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_auth_user (user_id), INDEX idx_auth_expiry (expires_at),
  CONSTRAINT fk_auth_tokens_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NULL,
  action VARCHAR(80) NOT NULL,
  entity_type VARCHAR(80) NOT NULL,
  entity_id BIGINT UNSIGNED NULL,
  description VARCHAR(500) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_audit_created (created_at), INDEX idx_audit_user (user_id),
  CONSTRAINT fk_audit_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

INSERT INTO competitions (id,subject_group_id,owner_id,title,category,competition_level,organizer,venue,competition_date,start_date,end_date,start_time,end_time,teacher_in_charge,status)
SELECT seed.* FROM (
 SELECT 1 AS id,(SELECT id FROM subject_groups WHERE name='กลุ่มสาระการเรียนรู้วิทยาศาสตร์และเทคโนโลยี' LIMIT 1) AS subject_group_id,1 AS owner_id,'การแข่งขันโครงงานวิทยาศาสตร์' AS title,'โครงงาน' AS category,'ระดับเขตพื้นที่' AS competition_level,'สำนักงานเขตพื้นที่การศึกษา' AS organizer,'ศูนย์วิทยาศาสตร์จังหวัด' AS venue,DATE_ADD(CURDATE(),INTERVAL 8 DAY) AS competition_date,DATE_ADD(CURDATE(),INTERVAL 8 DAY) AS start_date,DATE_ADD(CURDATE(),INTERVAL 10 DAY) AS end_date,'09:00:00' AS start_time,'15:30:00' AS end_time,'ครูศิริพร ใจดี' AS teacher_in_charge,'upcoming' AS status
 UNION ALL SELECT 2,(SELECT id FROM subject_groups WHERE name='กลุ่มสาระการเรียนรู้ภาษาต่างประเทศ' LIMIT 1),1,'English Speech Contest','พูดสุนทรพจน์','ระดับจังหวัด','เครือข่ายโรงเรียน','โรงเรียนประจำจังหวัด',DATE_ADD(CURDATE(),INTERVAL 18 DAY),DATE_ADD(CURDATE(),INTERVAL 18 DAY),DATE_ADD(CURDATE(),INTERVAL 18 DAY),'08:30:00','12:00:00','ครูวราภรณ์ พูนสุข','upcoming'
 UNION ALL SELECT 3,(SELECT id FROM subject_groups WHERE name='กลุ่มสาระการเรียนรู้คณิตศาสตร์' LIMIT 1),1,'การแข่งขันคิดเลขเร็ว','ทักษะวิชาการ','ระดับเขตพื้นที่','สำนักงานเขตพื้นที่การศึกษา','หอประชุมกลาง',DATE_ADD(CURDATE(),INTERVAL 34 DAY),DATE_ADD(CURDATE(),INTERVAL 34 DAY),DATE_ADD(CURDATE(),INTERVAL 34 DAY),'09:00:00','12:00:00','ครูธนกฤต ชูศรี','upcoming'
 UNION ALL SELECT 4,(SELECT id FROM subject_groups WHERE name='กลุ่มสาระการเรียนรู้ภาษาไทย' LIMIT 1),1,'ประกวดอ่านทำนองเสนาะ','ภาษาและวรรณคดี','ระดับเครือข่าย','กลุ่มโรงเรียนเครือข่าย','โรงเรียนบ้านตัวอย่าง',DATE_SUB(CURDATE(),INTERVAL 15 DAY),DATE_SUB(CURDATE(),INTERVAL 15 DAY),DATE_SUB(CURDATE(),INTERVAL 15 DAY),'09:00:00','11:30:00','ครูกมลชนก แสงทอง','completed'
) seed WHERE NOT EXISTS (SELECT 1 FROM competitions LIMIT 1);

INSERT INTO achievements (id,competition_id,recorded_by,result_type,award_name,rank_name,requested_budget,actual_budget,suggestions,recorded_at)
SELECT 1,4,1,'award','เหรียญทอง','ชนะเลิศ',5000,4650,'ควรเพิ่มเวลาฝึกซ้อมก่อนการแข่งขัน',NOW()
WHERE EXISTS (SELECT 1 FROM competitions WHERE id=4) AND NOT EXISTS (SELECT 1 FROM achievements WHERE competition_id=4);

INSERT INTO achievement_files (id,achievement_id,original_name,stored_name,mime_type,file_size)
SELECT 1,1,'ภาพรับรางวัล.png','competition-award-demo.svg','image/svg+xml',0
WHERE EXISTS (SELECT 1 FROM achievements WHERE id=1) AND NOT EXISTS (SELECT 1 FROM achievement_files WHERE achievement_id=1);
