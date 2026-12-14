SET NAMES utf8mb4;

CREATE DATABASE IF NOT EXISTS student_success_hub
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE student_success_hub;

CREATE TABLE subject_groups (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL UNIQUE,
  color CHAR(7) NOT NULL DEFAULT '#1d6158',
  sort_order SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE users (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  subject_group_id BIGINT UNSIGNED NULL,
  full_name VARCHAR(180) NOT NULL,
  username VARCHAR(80) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('teacher','subject_head','academic','admin') NOT NULL DEFAULT 'teacher',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_users_subject FOREIGN KEY (subject_group_id) REFERENCES subject_groups(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE competitions (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  subject_group_id BIGINT UNSIGNED NOT NULL,
  owner_id BIGINT UNSIGNED NOT NULL,
  title VARCHAR(255) NOT NULL,
  category VARCHAR(150) NOT NULL,
  competition_level VARCHAR(100) NOT NULL,
  organizer VARCHAR(200) NOT NULL,
  venue VARCHAR(255) NOT NULL,
  competition_date DATE NOT NULL,
  start_time TIME NULL,
  end_time TIME NULL,
  teacher_in_charge VARCHAR(255) NOT NULL,
  grade_level VARCHAR(100) NULL,
  budget DECIMAL(10,2) NULL,
  notes TEXT NULL,
  status ENUM('upcoming','completed','cancelled') NOT NULL DEFAULT 'upcoming',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_competition_date (competition_date),
  INDEX idx_competition_subject (subject_group_id),
  CONSTRAINT fk_competitions_subject FOREIGN KEY (subject_group_id) REFERENCES subject_groups(id),
  CONSTRAINT fk_competitions_owner FOREIGN KEY (owner_id) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE competition_files (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  competition_id BIGINT UNSIGNED NOT NULL,
  original_name VARCHAR(255) NOT NULL,
  stored_name VARCHAR(255) NOT NULL,
  mime_type VARCHAR(100) NOT NULL,
  file_size BIGINT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_competition_files_competition FOREIGN KEY (competition_id) REFERENCES competitions(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE achievements (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  competition_id BIGINT UNSIGNED NOT NULL UNIQUE,
  recorded_by BIGINT UNSIGNED NOT NULL,
  result_type ENUM('participated','award') NOT NULL,
  award_name VARCHAR(255) NULL,
  rank_name VARCHAR(150) NULL,
  score DECIMAL(8,2) NULL,
  summary TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_achievements_competition FOREIGN KEY (competition_id) REFERENCES competitions(id) ON DELETE CASCADE,
  CONSTRAINT fk_achievements_user FOREIGN KEY (recorded_by) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE achievement_files (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  achievement_id BIGINT UNSIGNED NOT NULL,
  original_name VARCHAR(255) NOT NULL,
  stored_name VARCHAR(255) NOT NULL,
  mime_type VARCHAR(100) NOT NULL,
  file_size BIGINT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_achievement_files_achievement FOREIGN KEY (achievement_id) REFERENCES achievements(id) ON DELETE CASCADE
) ENGINE=InnoDB;
