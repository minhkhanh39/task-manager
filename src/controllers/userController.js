const pool = require('../config/database');

// GET /api/users  (admin/manager only)
const getAllUsers = async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, name, email, role, is_active, created_at FROM users ORDER BY created_at DESC'
    );
    res.json({ success: true, data: { users: result.rows } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Lỗi server' });
  }
};

// GET /api/users/:id
const getUserById = async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, name, email, role, is_active, avatar_url, created_at FROM users WHERE id = $1',
      [req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng' });
    }

    // Thống kê tasks của user
    const stats = await pool.query(`
      SELECT
        COUNT(*) AS total_tasks,
        COUNT(*) FILTER (WHERE status = 'done') AS completed_tasks,
        COUNT(*) FILTER (WHERE status = 'in_progress') AS ongoing_tasks
      FROM tasks WHERE assignee_id = $1
    `, [req.params.id]);

    res.json({ success: true, data: { user: { ...result.rows[0], taskStats: stats.rows[0] } } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Lỗi server' });
  }
};

// PUT /api/users/:id
const updateUser = async (req, res) => {
  try {
    const targetId = parseInt(req.params.id);
    if (req.user.role === 'member' && req.user.id !== targetId) {
      return res.status(403).json({ success: false, message: 'Không có quyền chỉnh sửa' });
    }

    const { name, avatar_url, role, is_active } = req.body;

    // Chỉ admin mới đổi được role và is_active
    const finalRole = req.user.role === 'admin' ? role : undefined;
    const finalActive = req.user.role === 'admin' ? is_active : undefined;

    const result = await pool.query(`
      UPDATE users SET
        name       = COALESCE($1, name),
        avatar_url = COALESCE($2, avatar_url),
        role       = COALESCE($3, role),
        is_active  = COALESCE($4, is_active)
      WHERE id = $5
      RETURNING id, name, email, role, is_active, avatar_url
    `, [name, avatar_url, finalRole, finalActive, targetId]);

    res.json({ success: true, message: 'Cập nhật thành công', data: { user: result.rows[0] } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Lỗi server' });
  }
};

// DELETE /api/users/:id (admin only)
const deleteUser = async (req, res) => {
  try {
    if (parseInt(req.params.id) === req.user.id) {
      return res.status(400).json({ success: false, message: 'Không thể xóa tài khoản của chính mình' });
    }
    await pool.query('DELETE FROM users WHERE id = $1', [req.params.id]);
    res.json({ success: true, message: 'Xóa người dùng thành công' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Lỗi server' });
  }
};

module.exports = { getAllUsers, getUserById, updateUser, deleteUser };
