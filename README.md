# 📋 Task Manager API

Node.js + Express.js + PostgreSQL + JWT  
Chạy trên **Windows**, kết nối PostgreSQL trên **Ubuntu Server**.

---

## ⚡ Các bước chạy trên Windows

### 1. Cài Node.js (nếu chưa có)
Tải tại: https://nodejs.org → chọn **LTS** → cài như bình thường.

Kiểm tra:
```
node -v
npm -v
```

### 2. Giải nén & cài thư viện
```
cd task-manager
npm install
```

### 3. Tạo file `.env`
```
copy .env.example .env
```
Mở file `.env` bằng Notepad, sửa 2 dòng này:
```
DB_HOST=192.168.x.x        ← IP máy Ubuntu của bạn
DB_PASSWORD=mật_khẩu       ← mật khẩu taskuser đã tạo trên Ubuntu
```

> **Tìm IP Ubuntu:**
> - Nếu dùng VirtualBox/VMware: vào Ubuntu gõ `ip a` → tìm dòng `inet 192.168.x.x`
> - Nếu dùng VPS: dùng IP public của VPS

### 4. Mở port PostgreSQL trên Ubuntu (chạy trên Ubuntu)
PostgreSQL mặc định chỉ nhận kết nối từ localhost.  
Cần cho phép Windows kết nối vào:

```bash
# Bước 4a — Sửa postgresql.conf
sudo nano /etc/postgresql/14/main/postgresql.conf
# Tìm dòng: #listen_addresses = 'localhost'
# Sửa thành:  listen_addresses = '*'

# Bước 4b — Sửa pg_hba.conf
sudo nano /etc/postgresql/14/main/pg_hba.conf
# Thêm dòng này vào cuối file:
# host    task_manager_db    taskuser    0.0.0.0/0    md5

# Bước 4c — Mở port 5432 trên firewall Ubuntu
sudo ufw allow 5432/tcp

# Bước 4d — Restart PostgreSQL
sudo systemctl restart postgresql
```

### 5. Khởi động API
```
npm run dev
```
✅ Server chạy tại: **http://localhost:3000**

---

## 🧪 Test nhanh (dùng cmd hoặc PowerShell)

```
# Kiểm tra server
curl http://localhost:3000/api/health

# Đăng ký
curl -X POST http://localhost:3000/api/auth/register -H "Content-Type: application/json" -d "{\"name\":\"Test User\",\"email\":\"test@test.com\",\"password\":\"123456\"}"

# Đăng nhập
curl -X POST http://localhost:3000/api/auth/login -H "Content-Type: application/json" -d "{\"email\":\"test@test.com\",\"password\":\"123456\"}"
```

Hoặc dùng **Postman** để test tiện hơn.

---

## 📌 API Endpoints

| Method | URL | Mô tả | Auth |
|--------|-----|-------|------|
| POST | `/api/auth/register` | Đăng ký | Không |
| POST | `/api/auth/login` | Đăng nhập, nhận token | Không |
| GET | `/api/auth/me` | Thông tin bản thân | JWT |
| PUT | `/api/auth/change-password` | Đổi mật khẩu | JWT |
| GET | `/api/tasks` | Danh sách tasks | JWT |
| GET | `/api/tasks/stats/summary` | Thống kê | JWT |
| GET | `/api/tasks/:id` | Chi tiết task + comments | JWT |
| POST | `/api/tasks` | Tạo task | JWT |
| PUT | `/api/tasks/:id` | Cập nhật task | JWT |
| DELETE | `/api/tasks/:id` | Xóa task | JWT |
| POST | `/api/tasks/:id/comments` | Thêm comment | JWT |
| GET | `/api/projects` | Danh sách projects | JWT |
| GET | `/api/projects/:id` | Chi tiết project | JWT |
| POST | `/api/projects` | Tạo project | Admin/Manager |
| PUT | `/api/projects/:id` | Cập nhật project | Admin/Manager |
| DELETE | `/api/projects/:id` | Xóa project | Admin/Manager |
| GET | `/api/users` | Danh sách users | Admin/Manager |
| PUT | `/api/users/:id` | Cập nhật profile | JWT |

**Truyền token:** Header `Authorization: Bearer <token>`

**Query params cho GET /api/tasks:**
- `?status=todo` hoặc `in_progress` hoặc `review` hoặc `done`
- `?priority=low` hoặc `medium` hoặc `high` hoặc `critical`
- `?assignee_id=1`
- `?project_id=1`
- `?page=1&limit=10`

---

## 🔑 Phân quyền

| Role | Quyền |
|------|-------|
| `admin` | Toàn quyền |
| `manager` | Tạo/sửa project, xem tất cả task |
| `member` | Chỉ thao tác task của mình |

Đăng ký mặc định là `member`. Muốn tạo `admin`:
```bash
# Chạy trên Ubuntu
psql -U taskuser -d task_manager_db -h localhost
UPDATE users SET role = 'admin' WHERE email = 'email_của_bạn';
```

---

## 🗂️ Cấu trúc thư mục

```
task-manager/
├── src/
│   ├── app.js                     # Khởi động server
│   ├── config/database.js         # Kết nối PostgreSQL
│   ├── middleware/auth.js         # Xác thực JWT + phân quyền
│   ├── controllers/
│   │   ├── authController.js      # Đăng ký / đăng nhập
│   │   ├── taskController.js      # CRUD task + comment + thống kê
│   │   ├── projectController.js   # CRUD project
│   │   └── userController.js      # Quản lý user
│   └── routes/index.js            # Tất cả routes
├── scripts/
│   ├── init.sql                   # Tạo bảng (đã chạy trên Ubuntu)
│   ├── nginx-task-manager.conf    # Config Nginx (deploy Ubuntu)
│   └── task-manager.service       # Systemd service (deploy Ubuntu)
├── ecosystem.config.js            # PM2 config (deploy Ubuntu)
├── .env.example                   # Mẫu cấu hình
└── package.json
```
