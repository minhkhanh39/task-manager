-- ============================================
-- TASK MANAGER DATABASE - KHỞI TẠO SCHEMA
-- ============================================

-- Tạo database (chạy với superuser)
-- CREATE DATABASE task_manager_db;
-- CREATE USER taskuser WITH ENCRYPTED PASSWORD 'your_password';
-- GRANT ALL PRIVILEGES ON DATABASE task_manager_db TO taskuser;

-- Kết nối vào task_manager_db rồi chạy các lệnh sau:

-- Bảng Users
CREATE TABLE IF NOT EXISTS users (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(100)        NOT NULL,
    email       VARCHAR(150)        UNIQUE NOT NULL,
    password    VARCHAR(255)        NOT NULL,
    role        VARCHAR(20)         NOT NULL DEFAULT 'member' CHECK (role IN ('admin', 'manager', 'member')),
    avatar_url  VARCHAR(255),
    is_active   BOOLEAN             NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Bảng Projects
CREATE TABLE IF NOT EXISTS projects (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(150)        NOT NULL,
    description TEXT,
    status      VARCHAR(20)         NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'archived')),
    owner_id    INT                 NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    deadline    DATE,
    created_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Bảng Tasks
CREATE TABLE IF NOT EXISTS tasks (
    id            SERIAL PRIMARY KEY,
    title         VARCHAR(200)      NOT NULL,
    description   TEXT,
    status        VARCHAR(20)       NOT NULL DEFAULT 'todo' CHECK (status IN ('todo', 'in_progress', 'review', 'done')),
    priority      VARCHAR(10)       NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical')),
    project_id    INT               REFERENCES projects(id) ON DELETE SET NULL,
    assignee_id   INT               REFERENCES users(id) ON DELETE SET NULL,
    created_by    INT               NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    due_date      DATE,
    completed_at  TIMESTAMP WITH TIME ZONE,
    created_at    TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at    TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Bảng Comments
CREATE TABLE IF NOT EXISTS comments (
    id          SERIAL PRIMARY KEY,
    task_id     INT                 NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    user_id     INT                 NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content     TEXT                NOT NULL,
    created_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes để tối ưu truy vấn
CREATE INDEX IF NOT EXISTS idx_tasks_status     ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_tasks_assignee   ON tasks(assignee_id);
CREATE INDEX IF NOT EXISTS idx_tasks_project    ON tasks(project_id);
CREATE INDEX IF NOT EXISTS idx_tasks_created_by ON tasks(created_by);
CREATE INDEX IF NOT EXISTS idx_comments_task    ON comments(task_id);

-- Function tự động cập nhật updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers
CREATE TRIGGER update_users_updated_at    BEFORE UPDATE ON users    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_projects_updated_at BEFORE UPDATE ON projects FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_tasks_updated_at    BEFORE UPDATE ON tasks    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_comments_updated_at BEFORE UPDATE ON comments FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Dữ liệu mẫu (admin account)
INSERT INTO users (name, email, password, role) VALUES
('Admin', 'admin@taskmanager.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin')
ON CONFLICT (email) DO NOTHING;

-- Mật khẩu mẫu: "password" (đã hash bằng bcrypt)
