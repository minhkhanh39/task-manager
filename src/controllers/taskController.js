const pool = require('../config/database');

// GET /api/tasks
const getAllTasks = async (req, res) => {
  try {
    const { status, priority, assignee_id, project_id, page = 1, limit = 10 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    const conditions = [];
    const params = [];
    let idx = 1;

    // Role-based filtering
    if (req.user.role === 'member') {
      conditions.push(`(t.assignee_id = $${idx} OR t.created_by = $${idx})`);
      params.push(req.user.id); idx++;
    }

    if (status)      { conditions.push(`t.status = $${idx}`);      params.push(status);      idx++; }
    if (priority)    { conditions.push(`t.priority = $${idx}`);    params.push(priority);    idx++; }
    if (assignee_id) { conditions.push(`t.assignee_id = $${idx}`); params.push(assignee_id); idx++; }
    if (project_id)  { conditions.push(`t.project_id = $${idx}`);  params.push(project_id);  idx++; }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countResult = await pool.query(`SELECT COUNT(*) FROM tasks t ${where}`, params);
    const total = parseInt(countResult.rows[0].count);

    params.push(parseInt(limit), offset);
    const result = await pool.query(`
      SELECT
        t.id, t.title, t.description, t.status, t.priority,
        t.due_date, t.completed_at, t.created_at, t.updated_at,
        p.id   AS project_id,   p.name AS project_name,
        a.id   AS assignee_id,  a.name AS assignee_name, a.email AS assignee_email,
        cb.id  AS creator_id,   cb.name AS creator_name
      FROM tasks t
      LEFT JOIN projects p ON t.project_id = p.id
      LEFT JOIN users    a ON t.assignee_id = a.id
      LEFT JOIN users   cb ON t.created_by  = cb.id
      ${where}
      ORDER BY t.created_at DESC
      LIMIT $${idx} OFFSET $${idx + 1}
    `, params);

    res.json({
      success: true,
      data: {
        tasks: result.rows,
        pagination: { total, page: parseInt(page), limit: parseInt(limit), totalPages: Math.ceil(total / parseInt(limit)) },
      },
    });
  } catch (error) {
    console.error('GetAllTasks error:', error);
    res.status(500).json({ success: false, message: 'Lỗi server' });
  }
};

// GET /api/tasks/:id
const getTaskById = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        t.*,
        p.name AS project_name,
        a.name AS assignee_name, a.email AS assignee_email,
        cb.name AS creator_name,
        COALESCE(
          JSON_AGG(
            JSON_BUILD_OBJECT('id', c.id, 'content', c.content,
              'user_id', c.user_id, 'user_name', u.name, 'created_at', c.created_at)
            ORDER BY c.created_at ASC
          ) FILTER (WHERE c.id IS NOT NULL), '[]'
        ) AS comments
      FROM tasks t
      LEFT JOIN projects p  ON t.project_id  = p.id
      LEFT JOIN users    a  ON t.assignee_id  = a.id
      LEFT JOIN users   cb  ON t.created_by   = cb.id
      LEFT JOIN comments c  ON c.task_id      = t.id
      LEFT JOIN users    u  ON c.user_id       = u.id
      WHERE t.id = $1
      GROUP BY t.id, p.name, a.name, a.email, cb.name
    `, [req.params.id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy task' });
    }
    res.json({ success: true, data: { task: result.rows[0] } });
  } catch (error) {
    console.error('GetTaskById error:', error);
    res.status(500).json({ success: false, message: 'Lỗi server' });
  }
};

// POST /api/tasks
const createTask = async (req, res) => {
  try {
    const { title, description, priority = 'medium', project_id, assignee_id, due_date } = req.body;

    const result = await pool.query(`
      INSERT INTO tasks (title, description, priority, project_id, assignee_id, created_by, due_date)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `, [title, description, priority, project_id || null, assignee_id || null, req.user.id, due_date || null]);

    res.status(201).json({ success: true, message: 'Tạo task thành công', data: { task: result.rows[0] } });
  } catch (error) {
    console.error('CreateTask error:', error);
    res.status(500).json({ success: false, message: 'Lỗi server' });
  }
};

// PUT /api/tasks/:id
const updateTask = async (req, res) => {
  try {
    const { id } = req.params;
    const task = await pool.query('SELECT * FROM tasks WHERE id = $1', [id]);
    if (task.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy task' });
    }

    // Chỉ creator, assignee, admin/manager mới được sửa
    const t = task.rows[0];
    if (req.user.role === 'member' && t.created_by !== req.user.id && t.assignee_id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Bạn không có quyền sửa task này' });
    }

    const { title, description, status, priority, assignee_id, project_id, due_date } = req.body;
    const completedAt = status === 'done' ? 'NOW()' : 'NULL';

    const result = await pool.query(`
      UPDATE tasks SET
        title        = COALESCE($1, title),
        description  = COALESCE($2, description),
        status       = COALESCE($3, status),
        priority     = COALESCE($4, priority),
        assignee_id  = COALESCE($5, assignee_id),
        project_id   = COALESCE($6, project_id),
        due_date     = COALESCE($7, due_date),
        completed_at = CASE WHEN $3 = 'done' THEN NOW() WHEN $3 IS NOT NULL THEN NULL ELSE completed_at END
      WHERE id = $8
      RETURNING *
    `, [title, description, status, priority, assignee_id, project_id, due_date, id]);

    res.json({ success: true, message: 'Cập nhật task thành công', data: { task: result.rows[0] } });
  } catch (error) {
    console.error('UpdateTask error:', error);
    res.status(500).json({ success: false, message: 'Lỗi server' });
  }
};

// DELETE /api/tasks/:id
const deleteTask = async (req, res) => {
  try {
    const { id } = req.params;
    const task = await pool.query('SELECT * FROM tasks WHERE id = $1', [id]);
    if (task.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy task' });
    }

    if (req.user.role === 'member' && task.rows[0].created_by !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Bạn không có quyền xóa task này' });
    }

    await pool.query('DELETE FROM tasks WHERE id = $1', [id]);
    res.json({ success: true, message: 'Xóa task thành công' });
  } catch (error) {
    console.error('DeleteTask error:', error);
    res.status(500).json({ success: false, message: 'Lỗi server' });
  }
};

// POST /api/tasks/:id/comments
const addComment = async (req, res) => {
  try {
    const { content } = req.body;
    const task = await pool.query('SELECT id FROM tasks WHERE id = $1', [req.params.id]);
    if (task.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy task' });
    }

    const result = await pool.query(
      'INSERT INTO comments (task_id, user_id, content) VALUES ($1, $2, $3) RETURNING *',
      [req.params.id, req.user.id, content]
    );
    res.status(201).json({ success: true, message: 'Thêm bình luận thành công', data: { comment: result.rows[0] } });
  } catch (error) {
    console.error('AddComment error:', error);
    res.status(500).json({ success: false, message: 'Lỗi server' });
  }
};

// GET /api/tasks/stats/summary
const getStats = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        COUNT(*)                                           AS total,
        COUNT(*) FILTER (WHERE status = 'todo')           AS todo,
        COUNT(*) FILTER (WHERE status = 'in_progress')    AS in_progress,
        COUNT(*) FILTER (WHERE status = 'review')         AS review,
        COUNT(*) FILTER (WHERE status = 'done')           AS done,
        COUNT(*) FILTER (WHERE priority = 'critical')     AS critical,
        COUNT(*) FILTER (WHERE due_date < NOW() AND status != 'done') AS overdue
      FROM tasks
      ${req.user.role === 'member' ? 'WHERE assignee_id = $1 OR created_by = $1' : ''}
    `, req.user.role === 'member' ? [req.user.id] : []);

    res.json({ success: true, data: { stats: result.rows[0] } });
  } catch (error) {
    console.error('GetStats error:', error);
    res.status(500).json({ success: false, message: 'Lỗi server' });
  }
};

module.exports = { getAllTasks, getTaskById, createTask, updateTask, deleteTask, addComment, getStats };
