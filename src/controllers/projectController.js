const pool = require('../config/database');

// GET /api/projects
const getAllProjects = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        p.*,
        u.name AS owner_name,
        COUNT(t.id) AS task_count,
        COUNT(t.id) FILTER (WHERE t.status = 'done') AS completed_tasks
      FROM projects p
      LEFT JOIN users u ON p.owner_id = u.id
      LEFT JOIN tasks t ON t.project_id = p.id
      GROUP BY p.id, u.name
      ORDER BY p.created_at DESC
    `);
    res.json({ success: true, data: { projects: result.rows } });
  } catch (error) {
    console.error('GetAllProjects error:', error);
    res.status(500).json({ success: false, message: 'Lỗi server' });
  }
};

// GET /api/projects/:id
const getProjectById = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT p.*, u.name AS owner_name FROM projects p
      LEFT JOIN users u ON p.owner_id = u.id
      WHERE p.id = $1
    `, [req.params.id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy project' });
    }

    const tasks = await pool.query(
      'SELECT * FROM tasks WHERE project_id = $1 ORDER BY created_at DESC',
      [req.params.id]
    );

    res.json({ success: true, data: { project: { ...result.rows[0], tasks: tasks.rows } } });
  } catch (error) {
    console.error('GetProjectById error:', error);
    res.status(500).json({ success: false, message: 'Lỗi server' });
  }
};

// POST /api/projects
const createProject = async (req, res) => {
  try {
    const { name, description, deadline } = req.body;
    const result = await pool.query(
      'INSERT INTO projects (name, description, owner_id, deadline) VALUES ($1, $2, $3, $4) RETURNING *',
      [name, description, req.user.id, deadline || null]
    );
    res.status(201).json({ success: true, message: 'Tạo project thành công', data: { project: result.rows[0] } });
  } catch (error) {
    console.error('CreateProject error:', error);
    res.status(500).json({ success: false, message: 'Lỗi server' });
  }
};

// PUT /api/projects/:id
const updateProject = async (req, res) => {
  try {
    const project = await pool.query('SELECT * FROM projects WHERE id = $1', [req.params.id]);
    if (project.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy project' });
    }
    if (req.user.role === 'member') {
      return res.status(403).json({ success: false, message: 'Không có quyền' });
    }

    const { name, description, status, deadline } = req.body;
    const result = await pool.query(`
      UPDATE projects SET
        name        = COALESCE($1, name),
        description = COALESCE($2, description),
        status      = COALESCE($3, status),
        deadline    = COALESCE($4, deadline)
      WHERE id = $5 RETURNING *
    `, [name, description, status, deadline, req.params.id]);

    res.json({ success: true, message: 'Cập nhật project thành công', data: { project: result.rows[0] } });
  } catch (error) {
    console.error('UpdateProject error:', error);
    res.status(500).json({ success: false, message: 'Lỗi server' });
  }
};

// DELETE /api/projects/:id
const deleteProject = async (req, res) => {
  try {
    const project = await pool.query('SELECT * FROM projects WHERE id = $1', [req.params.id]);
    if (project.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy project' });
    }
    if (!['admin', 'manager'].includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Không có quyền' });
    }

    await pool.query('DELETE FROM projects WHERE id = $1', [req.params.id]);
    res.json({ success: true, message: 'Xóa project thành công' });
  } catch (error) {
    console.error('DeleteProject error:', error);
    res.status(500).json({ success: false, message: 'Lỗi server' });
  }
};

module.exports = { getAllProjects, getProjectById, createProject, updateProject, deleteProject };
