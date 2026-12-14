<?php
declare(strict_types=1);

// คัดลอกไฟล์นี้เป็น config.php บนเซิร์ฟเวอร์ แล้วแก้ค่าฐานข้อมูลและโดเมน
return [
    'db_host' => '127.0.0.1',
    'db_port' => 3306,
    'db_name' => 'student_success_hub',
    'db_user' => 'student_success_user',
    'db_pass' => '12345678',
    'allowed_origins' => [
        'http://192.168.80.250',
    ],
    'max_upload_size' => 10 * 1024 * 1024,
];
