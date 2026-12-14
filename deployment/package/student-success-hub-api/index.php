<?php
declare(strict_types=1);

$config = require __DIR__ . '/config.php';
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin !== '' && in_array($origin, $config['allowed_origins'], true)) {
    header('Access-Control-Allow-Origin: ' . $origin);
    header('Vary: Origin');
}
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Content-Type: application/json; charset=utf-8');

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

function respond(array $data, int $status = 200): never {
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function database(array $config): PDO {
    $dsn = sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4', $config['db_host'], $config['db_port'], $config['db_name']);
    return new PDO($dsn, $config['db_user'], $config['db_pass'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
}

function requestJson(): array {
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') return [];
    try { return json_decode($raw, true, 512, JSON_THROW_ON_ERROR); }
    catch (JsonException) { respond(['message' => 'รูปแบบ JSON ไม่ถูกต้อง'], 400); }
}

function baseUrl(): string {
    $https = isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off';
    $scheme = $https ? 'https' : 'http';
    $host = $_SERVER['HTTP_HOST'] ?? 'localhost';
    $scriptName = str_replace('\\', '/', $_SERVER['SCRIPT_NAME'] ?? '/student-success-hub-api/index.php');
    return $scheme . '://' . $host . rtrim(dirname($scriptName), '/.');
}

function userOutput(array $row): array {
    return [
        'id'=>(int)$row['id'], 'subjectGroupId'=>$row['subject_group_id']!==null?(int)$row['subject_group_id']:null,
        'fullName'=>$row['full_name'], 'username'=>$row['username'],
        'role'=>$row['role']==='admin'?'admin':'subject', 'subjectGroupName'=>$row['subject_group_name']??null,
        'mustChangePassword'=>(bool)($row['must_change_password']??false),
    ];
}

function bearerToken(): string {
    $header=$_SERVER['HTTP_AUTHORIZATION']??$_SERVER['REDIRECT_HTTP_AUTHORIZATION']??'';
    if($header===''&&function_exists('getallheaders')){
        $headers=getallheaders();$header=(string)($headers['Authorization']??$headers['authorization']??'');
    }
    if(!preg_match('/^Bearer\s+(.+)$/i',$header,$match))return '';
    return trim($match[1]);
}

function requireUser(PDO $pdo): array {
    $token=bearerToken();
    if($token==='')respond(['message'=>'กรุณาเข้าสู่ระบบ'],401);
    $stmt=$pdo->prepare("SELECT u.*,s.name AS subject_group_name FROM auth_tokens t JOIN users u ON u.id=t.user_id LEFT JOIN subject_groups s ON s.id=u.subject_group_id WHERE t.token_hash=? AND t.expires_at>NOW() AND u.is_active=1 LIMIT 1");
    $stmt->execute([hash('sha256',$token)]);$user=$stmt->fetch();
    if(!$user)respond(['message'=>'เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่'],401);
    return $user;
}

function canManageCompetition(PDO $pdo, array $user, int $competitionId): bool {
    if($user['role']==='admin')return true;
    $stmt=$pdo->prepare('SELECT owner_id FROM competitions WHERE id=?');$stmt->execute([$competitionId]);
    return (int)$stmt->fetchColumn()===(int)$user['id'];
}

function requireAdmin(array $user): void {
    if($user['role']!=='admin')respond(['message'=>'สำหรับผู้ดูแลระบบเท่านั้น'],403);
}

function audit(PDO $pdo, array $user, string $action, string $entityType, ?int $entityId, string $description): void {
    $stmt=$pdo->prepare('INSERT INTO audit_logs (user_id,action,entity_type,entity_id,description) VALUES (?,?,?,?,?)');
    $stmt->execute([(int)$user['id'],$action,$entityType,$entityId,$description]);
}

function adminData(PDO $pdo): array {
    $users=array_map(static fn(array $row)=>userOutput($row)+['isActive'=>(bool)$row['is_active']],$pdo->query('SELECT u.*,s.name AS subject_group_name FROM users u LEFT JOIN subject_groups s ON s.id=u.subject_group_id ORDER BY u.role="admin" DESC,u.id')->fetchAll());
    $subjects=array_map(static fn(array $row)=>['id'=>(int)$row['id'],'name'=>$row['name'],'color'=>$row['color'],'isActive'=>(bool)$row['is_active']],$pdo->query('SELECT id,name,color,is_active FROM subject_groups ORDER BY sort_order,id')->fetchAll());
    $logs=array_map(static fn(array $row)=>['id'=>(int)$row['id'],'actor'=>$row['actor']??'ระบบ','action'=>$row['action'],'entityType'=>$row['entity_type'],'description'=>$row['description'],'createdAt'=>str_replace(' ','T',$row['created_at'])],$pdo->query('SELECT l.*,u.full_name AS actor FROM audit_logs l LEFT JOIN users u ON u.id=l.user_id ORDER BY l.id DESC LIMIT 100')->fetchAll());
    return ['users'=>$users,'subjects'=>$subjects,'logs'=>$logs];
}

function competitionPayload(array $input): array {
    $required = ['subjectGroupId','title','category','competitionLevel','organizer','venue','startDate','endDate','teacherInCharge'];
    foreach ($required as $field) {
        if (!isset($input[$field]) || trim((string)$input[$field]) === '') respond(['message' => "กรุณาระบุ {$field}"], 422);
    }
    if ((string)$input['endDate'] < (string)$input['startDate']) respond(['message' => 'วันสิ้นสุดต้องไม่ก่อนวันเริ่มต้น'], 422);
    $status = $input['status'] ?? 'upcoming';
    if (!in_array($status, ['upcoming','completed','cancelled'], true)) respond(['message' => 'สถานะการแข่งขันไม่ถูกต้อง'], 422);
    return [
        'subjectGroupId' => (int)$input['subjectGroupId'], 'title' => trim((string)$input['title']),
        'category' => trim((string)$input['category']), 'competitionLevel' => trim((string)$input['competitionLevel']),
        'organizer' => trim((string)$input['organizer']), 'venue' => trim((string)$input['venue']),
        'startDate' => (string)$input['startDate'], 'endDate' => (string)$input['endDate'],
        'startTime' => ($input['startTime'] ?? '') !== '' ? (string)$input['startTime'] : null,
        'endTime' => ($input['endTime'] ?? '') !== '' ? (string)$input['endTime'] : null,
        'teacherInCharge' => trim((string)$input['teacherInCharge']), 'status' => $status,
        'ownerId' => (int)($input['ownerId'] ?? 1),
    ];
}

function bootstrapData(PDO $pdo): array {
    $subjects = array_map(static fn(array $row) => ['id'=>(int)$row['id'],'name'=>$row['name'],'color'=>$row['color']], $pdo->query('SELECT id,name,color FROM subject_groups WHERE is_active=1 ORDER BY id')->fetchAll());
    $competitions = array_map(static fn(array $row) => [
        'id'=>(int)$row['id'],'subjectGroupId'=>(int)$row['subject_group_id'],'title'=>$row['title'],'category'=>$row['category'],
        'competitionLevel'=>$row['competition_level'],'organizer'=>$row['organizer'],'venue'=>$row['venue'],
        'startDate'=>$row['start_date'],'endDate'=>$row['end_date'],
        'startTime'=>$row['start_time'] ? substr($row['start_time'],0,5) : null,'endTime'=>$row['end_time'] ? substr($row['end_time'],0,5) : null,
        'teacherInCharge'=>$row['teacher_in_charge'],'status'=>$row['status'],'ownerId'=>(int)$row['owner_id'],
    ], $pdo->query('SELECT * FROM competitions ORDER BY start_date,id')->fetchAll());

    $achievementRows = $pdo->query('SELECT * FROM achievements ORDER BY recorded_at DESC,id DESC')->fetchAll();
    $attachmentRows = $pdo->query('SELECT * FROM achievement_files ORDER BY id')->fetchAll();
    $attachmentsByAchievement = [];
    $publicBase = baseUrl() . '/uploads/';
    foreach ($attachmentRows as $row) {
        $attachmentsByAchievement[(int)$row['achievement_id']][] = [
            'id'=>(int)$row['id'],'name'=>$row['original_name'],'url'=>$publicBase . rawurlencode($row['stored_name']),'type'=>$row['mime_type'],
        ];
    }
    $achievements = array_map(static function(array $row) use ($attachmentsByAchievement): array {
        $id=(int)$row['id'];
        return ['id'=>$id,'competitionId'=>(int)$row['competition_id'],'resultType'=>$row['result_type'],'awardName'=>$row['award_name'],'rank'=>$row['rank_name'],'requestedBudget'=>(float)$row['requested_budget'],'actualBudget'=>(float)$row['actual_budget'],'suggestions'=>$row['suggestions'],'attachments'=>$attachmentsByAchievement[$id]??[],'recordedAt'=>str_replace(' ','T',$row['recorded_at'])];
    }, $achievementRows);
    return ['subjects'=>$subjects,'competitions'=>$competitions,'achievements'=>$achievements];
}

function normalizedFiles(): array {
    if (!isset($_FILES['files'])) return [];
    $files = $_FILES['files'];
    if (!is_array($files['name'])) return [$files];
    $result=[];
    foreach ($files['name'] as $index=>$name) $result[]=['name'=>$name,'type'=>$files['type'][$index]??'','tmp_name'=>$files['tmp_name'][$index]??'','error'=>$files['error'][$index]??UPLOAD_ERR_NO_FILE,'size'=>$files['size'][$index]??0];
    return $result;
}

try {
    $pdo = database($config);
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    $path = '/' . trim($_SERVER['PATH_INFO'] ?? '/', '/');

    if ($method === 'GET' && $path === '/health') respond(['status'=>'ok','database'=>'connected','php'=>PHP_VERSION]);
    if ($method === 'GET' && $path === '/bootstrap') respond(bootstrapData($pdo));
    if ($method === 'POST' && $path === '/login') {
        $input=requestJson();$username=trim((string)($input['username']??''));$password=(string)($input['password']??'');
        if($username===''||$password==='')respond(['message'=>'กรุณากรอกชื่อผู้ใช้และรหัสผ่าน'],422);
        $stmt=$pdo->prepare('SELECT u.*,s.name AS subject_group_name FROM users u LEFT JOIN subject_groups s ON s.id=u.subject_group_id WHERE u.username=? AND u.is_active=1 LIMIT 1');$stmt->execute([$username]);$user=$stmt->fetch();
        if(!$user||!password_verify($password,$user['password_hash']))respond(['message'=>'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง'],401);
        $token=bin2hex(random_bytes(32));$pdo->prepare('DELETE FROM auth_tokens WHERE user_id=? OR expires_at<NOW()')->execute([(int)$user['id']]);
        $pdo->prepare('INSERT INTO auth_tokens (user_id,token_hash,expires_at) VALUES (?,?,DATE_ADD(NOW(),INTERVAL 12 HOUR))')->execute([(int)$user['id'],hash('sha256',$token)]);
        respond(['token'=>$token,'user'=>userOutput($user)]);
    }

    $user=requireUser($pdo);
    if ($method === 'POST' && $path === '/logout') {$token=bearerToken();$pdo->prepare('DELETE FROM auth_tokens WHERE token_hash=?')->execute([hash('sha256',$token)]);respond(['message'=>'ออกจากระบบแล้ว']);}
    if ($method === 'GET' && $path === '/me') respond(['user'=>userOutput($user)]);
    if ($method === 'POST' && $path === '/change-password') {
        $input=requestJson();$current=(string)($input['currentPassword']??'');$next=(string)($input['newPassword']??'');
        if(!password_verify($current,$user['password_hash']))respond(['message'=>'รหัสผ่านปัจจุบันไม่ถูกต้อง'],422);
        if(strlen($next)<8)respond(['message'=>'รหัสผ่านใหม่ต้องมีอย่างน้อย 8 ตัวอักษร'],422);
        if($current===$next)respond(['message'=>'รหัสผ่านใหม่ต้องไม่ซ้ำกับรหัสเดิม'],422);
        $pdo->prepare('UPDATE users SET password_hash=?,must_change_password=0 WHERE id=?')->execute([password_hash($next,PASSWORD_DEFAULT),(int)$user['id']]);
        $tokenHash=hash('sha256',bearerToken());$pdo->prepare('DELETE FROM auth_tokens WHERE user_id=? AND token_hash<>?')->execute([(int)$user['id'],$tokenHash]);
        audit($pdo,$user,'change_password','user',(int)$user['id'],'เปลี่ยนรหัสผ่านของตนเอง');
        $user['must_change_password']=0;respond(['message'=>'เปลี่ยนรหัสผ่านเรียบร้อย','user'=>userOutput($user)]);
    }

    if ($method === 'GET' && $path === '/admin/settings') {requireAdmin($user);respond(adminData($pdo));}
    if ($method === 'POST' && $path === '/admin/users') {
        requireAdmin($user);$input=requestJson();$fullName=trim((string)($input['fullName']??''));$username=trim((string)($input['username']??''));$role=(string)($input['role']??'subject');$subjectId=$role==='admin'?null:(int)($input['subjectGroupId']??0);$password=(string)($input['password']??'12345678');
        if($fullName===''||$username===''||!preg_match('/^[A-Za-z0-9._-]{3,40}$/',$username))respond(['message'=>'กรุณาระบุชื่อและ username ภาษาอังกฤษ 3–40 ตัว'],422);
        if(!in_array($role,['subject','admin'],true)||($role==='subject'&&$subjectId<1))respond(['message'=>'ข้อมูลสิทธิ์หรือกลุ่มสาระไม่ถูกต้อง'],422);
        if(strlen($password)<8)respond(['message'=>'รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร'],422);
        $check=$pdo->prepare('SELECT 1 FROM users WHERE username=?');$check->execute([$username]);if($check->fetchColumn())respond(['message'=>'username นี้ถูกใช้แล้ว'],409);
        $stmt=$pdo->prepare('INSERT INTO users (subject_group_id,full_name,username,password_hash,role,is_active,must_change_password) VALUES (?,?,?,?,?,1,0)');$stmt->execute([$subjectId,$fullName,$username,password_hash($password,PASSWORD_DEFAULT),$role==='admin'?'admin':'subject_head']);$id=(int)$pdo->lastInsertId();
        audit($pdo,$user,'create','user',$id,"เพิ่มบัญชี {$username}");respond(['message'=>'เพิ่มบัญชีแล้ว','data'=>adminData($pdo)],201);
    }
    if ($method === 'PUT' && preg_match('#^/admin/users/(\d+)$#',$path,$match)) {
        requireAdmin($user);$id=(int)$match[1];$input=requestJson();$fullName=trim((string)($input['fullName']??''));$username=trim((string)($input['username']??''));$role=(string)($input['role']??'subject');$active=(bool)($input['isActive']??true);$subjectId=$role==='admin'?null:(int)($input['subjectGroupId']??0);
        if($fullName===''||$username===''||!preg_match('/^[A-Za-z0-9._-]{3,40}$/',$username))respond(['message'=>'ข้อมูลชื่อหรือ username ไม่ถูกต้อง'],422);
        if($id===(int)$user['id']&&(!$active||$role!=='admin'))respond(['message'=>'ไม่สามารถปิดหรือเปลี่ยนสิทธิ์บัญชีของตนเองได้'],422);
        $check=$pdo->prepare('SELECT 1 FROM users WHERE username=? AND id<>?');$check->execute([$username,$id]);if($check->fetchColumn())respond(['message'=>'username นี้ถูกใช้แล้ว'],409);
        $stmt=$pdo->prepare('UPDATE users SET subject_group_id=?,full_name=?,username=?,role=?,is_active=? WHERE id=?');$stmt->execute([$subjectId,$fullName,$username,$role==='admin'?'admin':'subject_head',$active?1:0,$id]);
        audit($pdo,$user,'update','user',$id,"แก้ไขบัญชี {$username}");respond(['message'=>'แก้ไขบัญชีแล้ว','data'=>adminData($pdo)]);
    }
    if ($method === 'POST' && preg_match('#^/admin/users/(\d+)/reset-password$#',$path,$match)) {
        requireAdmin($user);$id=(int)$match[1];if($id===(int)$user['id'])respond(['message'=>'กรุณาเปลี่ยนรหัสผ่านของตนเองจากปุ่มรูปกุญแจด้านบน'],422);$input=requestJson();$password=(string)($input['password']??'12345678');if(strlen($password)<8)respond(['message'=>'รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร'],422);
        $pdo->prepare('UPDATE users SET password_hash=?,must_change_password=0 WHERE id=?')->execute([password_hash($password,PASSWORD_DEFAULT),$id]);$pdo->prepare('DELETE FROM auth_tokens WHERE user_id=?')->execute([$id]);
        audit($pdo,$user,'reset_password','user',$id,'รีเซ็ตรหัสผ่านผู้ใช้');respond(['message'=>'รีเซ็ตรหัสผ่านแล้ว','data'=>adminData($pdo)]);
    }
    if ($method === 'POST' && $path === '/admin/subjects') {
        requireAdmin($user);$input=requestJson();$name=trim((string)($input['name']??''));$color=(string)($input['color']??'#7039FF');if($name===''||!preg_match('/^#[0-9A-Fa-f]{6}$/',$color))respond(['message'=>'ชื่อหรือสีไม่ถูกต้อง'],422);
        $sort=(int)$pdo->query('SELECT COALESCE(MAX(sort_order),0)+1 FROM subject_groups')->fetchColumn();$stmt=$pdo->prepare('INSERT INTO subject_groups (name,color,sort_order,is_active) VALUES (?,?,?,1)');$stmt->execute([$name,$color,$sort]);$id=(int)$pdo->lastInsertId();audit($pdo,$user,'create','subject',$id,"เพิ่มกลุ่ม {$name}");respond(['message'=>'เพิ่มกลุ่มสาระแล้ว','data'=>adminData($pdo)],201);
    }
    if ($method === 'PUT' && preg_match('#^/admin/subjects/(\d+)$#',$path,$match)) {
        requireAdmin($user);$id=(int)$match[1];$input=requestJson();$name=trim((string)($input['name']??''));$color=(string)($input['color']??'#7039FF');$active=(bool)($input['isActive']??true);if($name===''||!preg_match('/^#[0-9A-Fa-f]{6}$/',$color))respond(['message'=>'ชื่อหรือสีไม่ถูกต้อง'],422);
        $pdo->prepare('UPDATE subject_groups SET name=?,color=?,is_active=? WHERE id=?')->execute([$name,$color,$active?1:0,$id]);audit($pdo,$user,'update','subject',$id,"แก้ไขกลุ่ม {$name}");respond(['message'=>'แก้ไขกลุ่มสาระแล้ว','data'=>adminData($pdo)]);
    }
    if ($method === 'DELETE' && preg_match('#^/admin/subjects/(\d+)$#',$path,$match)) {
        requireAdmin($user);$id=(int)$match[1];$check=$pdo->prepare('SELECT (SELECT COUNT(*) FROM competitions WHERE subject_group_id=?)+(SELECT COUNT(*) FROM users WHERE subject_group_id=?)');$check->execute([$id,$id]);if((int)$check->fetchColumn()>0)respond(['message'=>'กลุ่มนี้มีผู้ใช้หรือการแข่งขันอยู่ กรุณาปิดใช้งานแทนการลบ'],409);
        $pdo->prepare('DELETE FROM subject_groups WHERE id=?')->execute([$id]);audit($pdo,$user,'delete','subject',$id,'ลบกลุ่มสาระที่ยังไม่มีข้อมูล');respond(['message'=>'ลบกลุ่มสาระแล้ว','data'=>adminData($pdo)]);
    }

    if ($method === 'POST' && $path === '/competitions') {
        $data=competitionPayload(requestJson());
        if($user['role']!=='admin'){$data['subjectGroupId']=(int)$user['subject_group_id'];}
        $data['ownerId']=(int)$user['id'];
        $stmt=$pdo->prepare('INSERT INTO competitions (subject_group_id,title,category,competition_level,organizer,venue,competition_date,start_date,end_date,start_time,end_time,teacher_in_charge,status,owner_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)');
        $stmt->execute([$data['subjectGroupId'],$data['title'],$data['category'],$data['competitionLevel'],$data['organizer'],$data['venue'],$data['startDate'],$data['startDate'],$data['endDate'],$data['startTime'],$data['endTime'],$data['teacherInCharge'],$data['status'],$data['ownerId']]);
        $newId=(int)$pdo->lastInsertId();audit($pdo,$user,'create','competition',$newId,"เพิ่มการแข่งขัน {$data['title']}");
        respond(['message'=>'บันทึกรายการแข่งขันแล้ว','id'=>$newId,'data'=>bootstrapData($pdo)],201);
    }

    if ($method === 'PUT' && preg_match('#^/competitions/(\d+)$#',$path,$match)) {
        $id=(int)$match[1];$data=competitionPayload(requestJson());
        if(!canManageCompetition($pdo,$user,$id))respond(['message'=>'คุณไม่มีสิทธิ์แก้ไขรายการนี้'],403);
        if($user['role']!=='admin'){$data['subjectGroupId']=(int)$user['subject_group_id'];}
        $stmt=$pdo->prepare('UPDATE competitions SET subject_group_id=?,title=?,category=?,competition_level=?,organizer=?,venue=?,competition_date=?,start_date=?,end_date=?,start_time=?,end_time=?,teacher_in_charge=?,status=? WHERE id=?');
        $stmt->execute([$data['subjectGroupId'],$data['title'],$data['category'],$data['competitionLevel'],$data['organizer'],$data['venue'],$data['startDate'],$data['startDate'],$data['endDate'],$data['startTime'],$data['endTime'],$data['teacherInCharge'],$data['status'],$id]);
        if ($stmt->rowCount()===0 && !$pdo->query('SELECT 1 FROM competitions WHERE id='.$id)->fetchColumn()) respond(['message'=>'ไม่พบรายการแข่งขัน'],404);
        audit($pdo,$user,'update','competition',$id,"แก้ไขการแข่งขัน {$data['title']}");
        respond(['message'=>'แก้ไขข้อมูลเรียบร้อย','data'=>bootstrapData($pdo)]);
    }

    if ($method === 'DELETE' && preg_match('#^/competitions/(\d+)$#',$path,$match)) {
        $id=(int)$match[1];
        if(!canManageCompetition($pdo,$user,$id))respond(['message'=>'คุณไม่มีสิทธิ์ลบรายการนี้'],403);
        $stmt=$pdo->prepare('SELECT a.stored_name FROM achievement_files a JOIN achievements r ON r.id=a.achievement_id WHERE r.competition_id=?');$stmt->execute([$id]);$storedFiles=$stmt->fetchAll(PDO::FETCH_COLUMN);
        $delete=$pdo->prepare('DELETE FROM competitions WHERE id=?');$delete->execute([$id]);
        if ($delete->rowCount()===0) respond(['message'=>'ไม่พบรายการแข่งขัน'],404);
        foreach($storedFiles as $stored){$file=__DIR__.'/uploads/'.basename((string)$stored);if(is_file($file)&&$stored!=='competition-award-demo.svg')@unlink($file);}
        audit($pdo,$user,'delete','competition',$id,'ลบรายการแข่งขัน');
        respond(['message'=>'ลบรายการแข่งขันแล้ว','data'=>bootstrapData($pdo)]);
    }

    if ($method === 'POST' && $path === '/achievements') {
        try {$input=json_decode((string)($_POST['payload']??'{}'),true,512,JSON_THROW_ON_ERROR);} catch(JsonException){respond(['message'=>'ข้อมูลผลการแข่งขันไม่ถูกต้อง'],400);}
        $competitionId=(int)($input['competitionId']??0);$resultType=(string)($input['resultType']??'');
        if($competitionId<1||!in_array($resultType,['participated','award'],true))respond(['message'=>'กรุณาเลือกรายการและผลการแข่งขัน'],422);
        if(!canManageCompetition($pdo,$user,$competitionId))respond(['message'=>'คุณไม่มีสิทธิ์บันทึกผลของรายการนี้'],403);
        $files=normalizedFiles();if(count($files)>10)respond(['message'=>'แนบไฟล์ได้สูงสุด 10 ไฟล์'],422);
        $allowed=['image/jpeg'=>'jpg','image/png'=>'png','application/pdf'=>'pdf'];$saved=[];
        $pdo->beginTransaction();
        try {
            $upsert=$pdo->prepare('INSERT INTO achievements (competition_id,recorded_by,result_type,award_name,rank_name,requested_budget,actual_budget,suggestions,recorded_at) VALUES (?,?,?,?,?,?,?,?,NOW()) ON DUPLICATE KEY UPDATE recorded_by=VALUES(recorded_by),result_type=VALUES(result_type),award_name=VALUES(award_name),rank_name=VALUES(rank_name),requested_budget=VALUES(requested_budget),actual_budget=VALUES(actual_budget),suggestions=VALUES(suggestions),recorded_at=NOW()');
            $upsert->execute([$competitionId,(int)$user['id'],$resultType,$resultType==='award'?($input['awardName']??null):null,$resultType==='award'?($input['rank']??null):null,(float)($input['requestedBudget']??0),(float)($input['actualBudget']??0),$input['suggestions']??null]);
            $find=$pdo->prepare('SELECT id FROM achievements WHERE competition_id=?');$find->execute([$competitionId]);$achievementId=(int)$find->fetchColumn();
            $finfo=new finfo(FILEINFO_MIME_TYPE);
            foreach($files as $file){
                if((int)$file['error']!==UPLOAD_ERR_OK)throw new RuntimeException('อัปโหลดไฟล์ไม่สำเร็จ');
                if((int)$file['size']>$config['max_upload_size'])throw new RuntimeException('แต่ละไฟล์ต้องมีขนาดไม่เกิน 10 MB');
                $mime=$finfo->file((string)$file['tmp_name'])?:'';if(!isset($allowed[$mime]))throw new RuntimeException('รองรับเฉพาะ PDF, JPG และ PNG');
                $storage=bin2hex(random_bytes(16)).'.'.$allowed[$mime];$target=__DIR__.'/uploads/'.$storage;
                if(!move_uploaded_file((string)$file['tmp_name'],$target))throw new RuntimeException('ไม่สามารถจัดเก็บไฟล์ได้');$saved[]=$target;
                $insert=$pdo->prepare('INSERT INTO achievement_files (achievement_id,original_name,stored_name,mime_type,file_size) VALUES (?,?,?,?,?)');$insert->execute([$achievementId,basename((string)$file['name']),$storage,$mime,(int)$file['size']]);
            }
            $pdo->prepare("UPDATE competitions SET status='completed' WHERE id=?")->execute([$competitionId]);$pdo->commit();
        } catch(Throwable $error) {if($pdo->inTransaction())$pdo->rollBack();foreach($saved as $file)if(is_file($file))@unlink($file);throw $error;}
        audit($pdo,$user,'update','achievement',$achievementId,'บันทึกผลการแข่งขันและงบประมาณ');
        respond(['message'=>'บันทึกผลการแข่งขันแล้ว','data'=>bootstrapData($pdo)],201);
    }

    respond(['message'=>'ไม่พบ API endpoint'],404);
} catch (PDOException $error) {
    respond(['message'=>'เชื่อมต่อฐานข้อมูลไม่ได้ กรุณาเปิด MySQL และตรวจ config.php','detail'=>$error->getCode()],503);
} catch (RuntimeException $error) {
    respond(['message'=>$error->getMessage()],422);
} catch (Throwable $error) {
    error_log($error->__toString());
    respond(['message'=>'เกิดข้อผิดพลาดภายในเซิร์ฟเวอร์'],500);
}
