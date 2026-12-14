<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/src/Database.php';
require_once dirname(__DIR__) . '/src/Response.php';

function storeUploadedFile(PDO $pdo, string $type, int $parentId): array
{
    if (!isset($_FILES['file']) || !is_array($_FILES['file'])) {
        Response::json(['error' => 'No file was uploaded.'], 422);
    }

    $file = $_FILES['file'];
    if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
        Response::json(['error' => 'The uploaded file is incomplete.'], 422);
    }
    if (($file['size'] ?? 0) > 10 * 1024 * 1024) {
        Response::json(['error' => 'File size must not exceed 10 MB.'], 422);
    }

    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']);
    $allowed = [
        'application/pdf' => 'pdf',
        'image/jpeg' => 'jpg',
        'image/png' => 'png',
    ];
    if (!isset($allowed[$mime])) {
        Response::json(['error' => 'Only PDF, JPG and PNG files are allowed.'], 422);
    }

    $directory = dirname(__DIR__) . '/storage/uploads/' . $type;
    if (!is_dir($directory) && !mkdir($directory, 0775, true) && !is_dir($directory)) {
        throw new RuntimeException('Unable to create the upload directory.');
    }

    $storedName = bin2hex(random_bytes(16)) . '.' . $allowed[$mime];
    $target = $directory . '/' . $storedName;
    if (!move_uploaded_file($file['tmp_name'], $target)) {
        throw new RuntimeException('Unable to save the uploaded file.');
    }

    $table = $type === 'competitions' ? 'competition_files' : 'achievement_files';
    $foreignKey = $type === 'competitions' ? 'competition_id' : 'achievement_id';
    try {
        $statement = $pdo->prepare(
            "INSERT INTO {$table} ({$foreignKey}, original_name, stored_name, mime_type, file_size)
             VALUES (:parent_id, :original_name, :stored_name, :mime_type, :file_size)"
        );
        $statement->execute([
            'parent_id' => $parentId,
            'original_name' => basename((string) $file['name']),
            'stored_name' => $storedName,
            'mime_type' => $mime,
            'file_size' => (int) $file['size'],
        ]);
    } catch (Throwable $error) {
        @unlink($target);
        throw $error;
    }

    return ['id' => (int) $pdo->lastInsertId(), 'name' => basename((string) $file['name'])];
}

$allowedOrigins = ['http://localhost:4200', 'http://127.0.0.1:4200'];
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (in_array($origin, $allowedOrigins, true)) {
    header("Access-Control-Allow-Origin: {$origin}");
}
header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$configFile = dirname(__DIR__) . '/config/database.php';
if (!is_file($configFile)) {
    Response::json([
        'error' => 'Database configuration is missing.',
        'hint' => 'Copy config/database.example.php to config/database.php',
    ], 503);
}

try {
    $pdo = (new Database(require $configFile))->connection();
    $method = $_SERVER['REQUEST_METHOD'];
    if (!empty($_SERVER['REQUEST_URI'])) {
        $requestPath = (string) parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
        $basePath = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '')), '/');
        $relativePath = $basePath !== '' && str_starts_with($requestPath, $basePath)
            ? substr($requestPath, strlen($basePath))
            : $requestPath;
        $path = '/' . trim($relativePath, '/');
    } else {
        $path = '/' . trim((string) ($_SERVER['PATH_INFO'] ?? ''), '/');
    }

    if ($method === 'GET' && $path === '/health') {
        Response::json(['status' => 'ok', 'service' => 'student-success-hub-api']);
    }

    if ($method === 'GET' && $path === '/subjects') {
        $rows = $pdo->query('SELECT id, name, color, is_active FROM subject_groups WHERE is_active = 1 ORDER BY sort_order, name')->fetchAll();
        Response::json(['data' => $rows]);
    }

    if ($method === 'GET' && $path === '/competitions') {
        $statement = $pdo->query(
            'SELECT c.*, s.name AS subject_group_name, s.color AS subject_group_color
             FROM competitions c
             INNER JOIN subject_groups s ON s.id = c.subject_group_id
             ORDER BY c.competition_date, c.start_time'
        );
        Response::json(['data' => $statement->fetchAll()]);
    }

    if ($method === 'GET' && $path === '/achievements') {
        $statement = $pdo->query(
            'SELECT id, competition_id, result_type, award_name, rank_name, score, summary, created_at
             FROM achievements
             ORDER BY created_at DESC'
        );
        Response::json(['data' => $statement->fetchAll()]);
    }

    if ($method === 'POST' && $path === '/competitions') {
        $input = json_decode((string) file_get_contents('php://input'), true);
        $required = ['subject_group_id', 'title', 'category', 'competition_level', 'organizer', 'venue', 'competition_date', 'teacher_in_charge'];
        foreach ($required as $field) {
            if (empty($input[$field])) {
                Response::json(['error' => "Missing required field: {$field}"], 422);
            }
        }
        $statement = $pdo->prepare(
            'INSERT INTO competitions
            (subject_group_id, owner_id, title, category, competition_level, organizer, venue, competition_date, start_time, end_time, teacher_in_charge, grade_level, budget, notes, status)
            VALUES
            (:subject_group_id, :owner_id, :title, :category, :competition_level, :organizer, :venue, :competition_date, :start_time, :end_time, :teacher_in_charge, :grade_level, :budget, :notes, :status)'
        );
        $statement->execute([
            'subject_group_id' => $input['subject_group_id'], 'owner_id' => $input['owner_id'] ?? 1,
            'title' => $input['title'], 'category' => $input['category'], 'competition_level' => $input['competition_level'],
            'organizer' => $input['organizer'], 'venue' => $input['venue'], 'competition_date' => $input['competition_date'],
            'start_time' => $input['start_time'] ?? null, 'end_time' => $input['end_time'] ?? null,
            'teacher_in_charge' => $input['teacher_in_charge'], 'grade_level' => $input['grade_level'] ?? null,
            'budget' => $input['budget'] ?? null, 'notes' => $input['notes'] ?? null, 'status' => $input['status'] ?? 'upcoming',
        ]);
        Response::json(['id' => (int) $pdo->lastInsertId(), 'message' => 'Competition created.'], 201);
    }

    if ($method === 'POST' && $path === '/achievements') {
        $input = json_decode((string) file_get_contents('php://input'), true);
        if (empty($input['competition_id']) || !in_array($input['result_type'] ?? '', ['participated', 'award'], true)) {
            Response::json(['error' => 'competition_id and a valid result_type are required.'], 422);
        }

        $pdo->beginTransaction();
        $statement = $pdo->prepare(
            'INSERT INTO achievements
            (competition_id, recorded_by, result_type, award_name, rank_name, score, summary)
            VALUES
            (:competition_id, :recorded_by, :result_type, :award_name, :rank_name, :score, :summary)
            ON DUPLICATE KEY UPDATE
              recorded_by = VALUES(recorded_by), result_type = VALUES(result_type),
              award_name = VALUES(award_name), rank_name = VALUES(rank_name),
              score = VALUES(score), summary = VALUES(summary), updated_at = CURRENT_TIMESTAMP'
        );
        $statement->execute([
            'competition_id' => $input['competition_id'], 'recorded_by' => $input['recorded_by'] ?? 1,
            'result_type' => $input['result_type'], 'award_name' => $input['award_name'] ?? null,
            'rank_name' => $input['rank_name'] ?? null, 'score' => $input['score'] ?? null,
            'summary' => $input['summary'] ?? null,
        ]);
        $pdo->prepare("UPDATE competitions SET status = 'completed' WHERE id = :id")
            ->execute(['id' => $input['competition_id']]);
        $pdo->commit();

        $id = (int) $pdo->query('SELECT id FROM achievements WHERE competition_id = ' . (int) $input['competition_id'])->fetchColumn();
        Response::json(['id' => $id, 'message' => 'Achievement saved.'], 201);
    }

    if ($method === 'POST' && preg_match('#^/competitions/(\d+)/files$#', $path, $matches)) {
        Response::json(storeUploadedFile($pdo, 'competitions', (int) $matches[1]), 201);
    }

    if ($method === 'POST' && preg_match('#^/achievements/(\d+)/files$#', $path, $matches)) {
        Response::json(storeUploadedFile($pdo, 'achievements', (int) $matches[1]), 201);
    }

    Response::json(['error' => 'Route not found.'], 404);
} catch (Throwable $error) {
    Response::json(['error' => 'Server error.', 'detail' => $error->getMessage()], 500);
}
