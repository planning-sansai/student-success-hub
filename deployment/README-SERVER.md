# นำ Student Success Hub ขึ้นเซิร์ฟเวอร์โรงเรียน

คู่มือนี้เขียนสำหรับเซิร์ฟเวอร์ `192.168.80.250` ที่ใช้ XAMPP for Linux ใน `/opt/lampp` และอัปโหลดไฟล์ด้วย WinSCP

## 1. สร้างแพ็กเกจบนเครื่องพัฒนา

เปิด PowerShell ที่ `C:\Users\Admin\Desktop\student-success-hub` แล้วรัน:

```powershell
powershell -ExecutionPolicy Bypass -File .\deployment\build-package.ps1
powershell -ExecutionPolicy Bypass -File .\deployment\export-database.ps1
```

ก่อนรันคำสั่งที่สองต้องเปิด MySQL ใน XAMPP ให้เรียบร้อย หากคำสั่งแจ้ง error ให้หยุดก่อนและห้ามสร้างไฟล์ SQL เปล่ามาแทน ตรวจว่า `current-data.sql` มีขนาดมากกว่า 0 ไบต์จึงค่อยอัปโหลด

ไฟล์พร้อมอัปโหลดอยู่ใน `deployment\package`:

- `student-success-hub` คือ Angular ที่ build แล้ว
- `student-success-hub-api` คือ PHP API, config, uploads และฐานข้อมูล

ไฟล์ `current-data.sql` มีข้อมูลจริงและ password hash จึงต้องเก็บเป็นความลับ

## 2. ตั้งค่าฐานข้อมูลใน config.php ก่อนอัปโหลด

เปิด `deployment\package\student-success-hub-api\config.php` แล้วแก้เฉพาะค่าต่อไปนี้:

```php
'db_host' => '127.0.0.1',
'db_port' => 3306,
'db_name' => 'student_success_hub',
'db_user' => 'student_success_user',
'db_pass' => 'ใส่รหัสผ่านฐานข้อมูลที่ตั้งใหม่',
'allowed_origins' => [
    'http://192.168.80.250',
],
```

ห้ามใช้รหัสผ่าน `12345678` เป็นรหัสผ่านฐานข้อมูล และไม่ควรส่งรหัสผ่านจริงผ่านแชต

## 3. อัปโหลดด้วย WinSCP

1. เชื่อมต่อ `root@192.168.80.250` ตามเดิม
2. ฝั่งซ้ายเปิด `C:\Users\Admin\Desktop\student-success-hub\deployment\package`
3. ฝั่งขวาเปิด `/opt/lampp/htdocs/`
4. ลากทั้งสองโฟลเดอร์ไปฝั่งขวา:
   - `student-success-hub`
   - `student-success-hub-api`
5. ตรวจว่าไฟล์ซ่อน `.htaccess` ถูกอัปโหลดไปด้วย

หากมีโฟลเดอร์ชื่อเดียวกันอยู่แล้ว ให้เปลี่ยนชื่อของเดิมเป็นไฟล์สำรองก่อน อย่าลบทันที

## 4. สร้างฐานข้อมูลบนเซิร์ฟเวอร์

เปิด Terminal จาก WinSCP หรือ SSH แล้วตรวจ XAMPP:

```bash
/opt/lampp/lampp status
```

เข้า MariaDB/MySQL (ถ้า root ไม่มีรหัสผ่าน ให้กด Enter เมื่อถาม):

```bash
/opt/lampp/bin/mysql -u root -p
```

รัน SQL ต่อไปนี้ โดยเปลี่ยน `ตั้งรหัสผ่านที่เดายากตรงนี้` ให้ตรงกับ `config.php`:

```sql
CREATE DATABASE IF NOT EXISTS student_success_hub
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE USER IF NOT EXISTS 'student_success_user'@'localhost'
  IDENTIFIED BY 'ตั้งรหัสผ่านที่เดายากตรงนี้';

GRANT ALL PRIVILEGES ON student_success_hub.*
  TO 'student_success_user'@'localhost';

FLUSH PRIVILEGES;
EXIT;
```

นำข้อมูลจากเครื่องทดสอบเข้าเซิร์ฟเวอร์ (ตัวเลือกที่แนะนำ):

```bash
/opt/lampp/bin/mysql -u student_success_user -p student_success_hub < /opt/lampp/htdocs/student-success-hub-api/database/current-data.sql
```

ถ้าต้องการติดตั้งระบบใหม่จากข้อมูลตัวอย่างในโปรเจกต์ ให้ใช้ `schema.sql` แทน `current-data.sql` แต่ห้าม import ทั้งสองไฟล์ซ้ำกัน:

```bash
/opt/lampp/bin/mysql -u student_success_user -p student_success_hub < /opt/lampp/htdocs/student-success-hub-api/database/schema.sql
```

เมื่อถามรหัสผ่าน ให้กรอกรหัสที่ตั้งไว้ คำสั่งจะไม่แสดงตัวอักษรบนหน้าจอ ซึ่งเป็นพฤติกรรมปกติ

## 5. ตั้งสิทธิ์ไฟล์

รันทีละคำสั่ง:

```bash
chown -R root:daemon /opt/lampp/htdocs/student-success-hub
chown -R root:daemon /opt/lampp/htdocs/student-success-hub-api

find /opt/lampp/htdocs/student-success-hub -type d -exec chmod 755 {} \;
find /opt/lampp/htdocs/student-success-hub -type f -exec chmod 644 {} \;
find /opt/lampp/htdocs/student-success-hub-api -type d -exec chmod 755 {} \;
find /opt/lampp/htdocs/student-success-hub-api -type f -exec chmod 644 {} \;

chown -R daemon:daemon /opt/lampp/htdocs/student-success-hub-api/uploads
chmod 750 /opt/lampp/htdocs/student-success-hub-api/uploads
chmod 640 /opt/lampp/htdocs/student-success-hub-api/config.php
```

## 6. ตรวจ Apache และ PHP

เว็บใช้ `.htaccess` จึงต้องเปิด `rewrite`, `headers` และ `AllowOverride All` ใน `/opt/lampp/etc/httpd.conf` ถ้าเปิด URL แล้วพบ 404 ให้ตรวจว่ามีบรรทัดเหล่านี้และไม่ได้ใส่ `#` ไว้ข้างหน้า:

```apache
LoadModule rewrite_module modules/mod_rewrite.so
LoadModule headers_module modules/mod_headers.so
```

ส่วน Directory ของ htdocs ควรอนุญาต `.htaccess`:

```apache
<Directory "/opt/lampp/htdocs">
    AllowOverride All
    Require all granted
</Directory>
```

ใน `/opt/lampp/etc/php.ini` ตั้งอย่างน้อย:

```ini
upload_max_filesize=10M
post_max_size=110M
```

จากนั้นรีสตาร์ต Apache:

```bash
/opt/lampp/lampp restartapache
```

## 7. เปิดทดสอบ

- เว็บ: `http://192.168.80.250/student-success-hub/`
- API: `http://192.168.80.250/student-success-hub-api/index.php/health`
- หน้าผู้บริหาร: `http://192.168.80.250/student-success-hub/summary`
- กำหนดการแข่งขัน: `http://192.168.80.250/student-success-hub/schedule`

ทดสอบจากเครื่องอื่นที่อยู่เครือข่ายเดียวกันด้วย:

1. เปิดหน้าสรุปและกำหนดการแข่งขันโดยไม่ล็อกอิน
2. ล็อกอิน แล้วเพิ่มและแก้ไขรายการหนึ่งรายการ
3. อัปโหลด JPG/PNG/PDF แล้วเปิดไฟล์กลับ
4. ดาวน์โหลด Excel และพิมพ์/บันทึก PDF
5. รีเฟรชหน้า `/summary` โดยตรงแล้วต้องไม่ขึ้น 404

## 8. แก้ปัญหาที่พบบ่อย

- หน้าเว็บเปิดได้ แต่รีเฟรชแล้ว 404: `.htaccess` ไม่ถูกอัปโหลด หรือ `AllowOverride All`/`rewrite` ยังไม่เปิด
- API ขึ้น 500/503: ตรวจ MySQL ด้วย `/opt/lampp/lampp status`, ค่าใน `config.php` และสิทธิ์ผู้ใช้ฐานข้อมูล
- อัปโหลดไฟล์ไม่ได้: ตรวจสิทธิ์โฟลเดอร์ `uploads` และค่าใน `php.ini`
- เครื่องอื่นเปิดไม่ได้: ตรวจว่าอยู่ LAN เดียวกัน และ firewall อนุญาต TCP port 80
- ภาษาไทยเพี้ยน: ฐานข้อมูลและตารางต้องเป็น `utf8mb4`

## 9. ก่อนเปิดใช้จริง

- เปลี่ยนรหัสผ่านเริ่มต้นของทุกบัญชี โดยเฉพาะ `admin`
- จำกัดการเข้าถึง WinSCP/SSH ของผู้ใช้ `root`
- สำรองฐานข้อมูลและโฟลเดอร์ `uploads` ทุกวัน
- หากจะเปิดจากอินเทอร์เน็ต ต้องติดตั้ง HTTPS และตรวจความปลอดภัยเพิ่มเติมก่อน
