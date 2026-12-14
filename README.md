# Student Success Hub

ระบบภายในโรงเรียนสำหรับบันทึกกำหนดการแข่งขันและผลงานนักเรียน

## เริ่ม Frontend

```powershell
cd frontend
npm install
npm start
```

เปิด http://localhost:4200

## เริ่ม PHP API ด้วย XAMPP

1. Import `database/schema.sql` และ `database/seed.sql` ผ่าน phpMyAdmin
2. คัดลอก `backend/config/database.example.php` เป็น `backend/config/database.php`
3. โปรเจกต์ถูกเชื่อมไว้ที่ `C:\xampp8.2\htdocs\student-success-hub` แบบ junction แล้ว
4. API health check: `http://localhost/student-success-hub/backend/public/health`

XAMPP 8.2 ใช้ Apache พอร์ต `80` ส่วน Angular ใช้พอร์ต `4200`

หาก import ผ่าน command line ให้ระบุ UTF-8:

```powershell
C:\xampp8.2\mysql\bin\mysql.exe -u root --default-character-set=utf8mb4 -e "source database/schema.sql; source database/seed.sql;"
```

ตอนนี้หน้า Angular ใช้ข้อมูลตัวอย่างใน localStorage เพื่อให้ทดลอง UX ได้ก่อน ส่วน PHP API และฐานข้อมูลเป็นโครงสำหรับระยะเชื่อมระบบจริง
