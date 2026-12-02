const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
app.use(express.json());

const db = new sqlite3.Database(path.join(__dirname, 'internships.db'));

function initDb() {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      db.run(
        `CREATE TABLE IF NOT EXISTS internships (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          domain TEXT NOT NULL,
          mode TEXT NOT NULL,
          location TEXT NOT NULL,
          skills TEXT NOT NULL,
          openings INTEGER NOT NULL CHECK (openings >= 0)
        )`,
        (err) => {
          if (err) return reject(err);
          db.get('SELECT COUNT(*) AS count FROM internships', (err2, row) => {
            if (err2) return reject(err2);
            if (row.count === 0 && fs.existsSync(path.join(__dirname, 'seed.json'))) {
              const seed = JSON.parse(fs.readFileSync(path.join(__dirname, 'seed.json'), 'utf8'));
              const stmt = db.prepare(
                'INSERT OR IGNORE INTO internships (id, title, domain, mode, location, skills, openings) VALUES (?, ?, ?, ?, ?, ?, ?)'
              );
              for (const item of seed.internships || []) {
                stmt.run(
                  item.id,
                  item.title,
                  item.domain,
                  item.mode,
                  item.location,
                  JSON.stringify(item.skills || []),
                  Number(item.openings)
                );
              }
              stmt.finalize((err3) => (err3 ? reject(err3) : resolve()));
            } else {
              resolve();
            }
          });
        }
      );
    });
  });
}

function formatRow(row) {
  return {
    id: row.id,
    title: row.title,
    domain: row.domain,
    mode: row.mode,
    location: row.location,
    skills: JSON.parse(row.skills || '[]'),
    openings: row.openings
  };
}

function validatePayload(body, isUpdate = false) {
  const errors = [];
  if (!isUpdate) {
    if (!body.id || typeof body.id !== 'string' || !body.id.trim()) errors.push('id is required');
    if (!body.title || typeof body.title !== 'string' || !body.title.trim()) errors.push('title is required');
    if (!body.domain || typeof body.domain !== 'string' || !body.domain.trim()) errors.push('domain is required');
    if (!body.mode || typeof body.mode !== 'string' || !body.mode.trim()) errors.push('mode is required');
    if (!body.location || typeof body.location !== 'string' || !body.location.trim()) errors.push('location is required');
    if (!Array.isArray(body.skills)) errors.push('skills must be an array');
    if (typeof body.openings !== 'number' || !Number.isInteger(body.openings) || body.openings < 0) {
      errors.push('openings must be a non-negative integer');
    }
  } else {
    if (body.title !== undefined && (typeof body.title !== 'string' || !body.title.trim())) errors.push('title must be a non-empty string');
    if (body.domain !== undefined && (typeof body.domain !== 'string' || !body.domain.trim())) errors.push('domain must be a non-empty string');
    if (body.mode !== undefined && (typeof body.mode !== 'string' || !body.mode.trim())) errors.push('mode must be a non-empty string');
    if (body.location !== undefined && (typeof body.location !== 'string' || !body.location.trim())) errors.push('location must be a non-empty string');
    if (body.skills !== undefined && !Array.isArray(body.skills)) errors.push('skills must be an array');
    if (body.openings !== undefined && (typeof body.openings !== 'number' || !Number.isInteger(body.openings) || body.openings < 0)) {
      errors.push('openings must be a non-negative integer');
    }
  }
  return errors;
}

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.get('/internships', (req, res) => {
  const { domain, mode, q } = req.query;
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
  const offset = (page - 1) * limit;

  const where = [];
  const params = [];

  if (domain) {
    where.push('LOWER(domain) = LOWER(?)');
    params.push(domain);
  }
  if (mode) {
    where.push('LOWER(mode) = LOWER(?)');
    params.push(mode);
  }
  if (q) {
    where.push('(LOWER(title) LIKE LOWER(?) OR LOWER(location) LIKE LOWER(?) OR LOWER(skills) LIKE LOWER(?))');
    params.push(`%${q}%`, `%${q}\%`, `\%${q}%`);
  }

  const whereClause = where.length ? 'WHERE ' + where.join(' AND ') : '';

  db.get(`SELECT COUNT(*) AS total FROM internships ${whereClause}`, params, (err, countRow) => {
    if (err) return res.status(500).json({ error: 'Database error' });

    db.all(
      `SELECT * FROM internships ${whereClause} ORDER BY id ASC LIMIT ? OFFSET ?`,
      [...params, limit, offset],
      (err2, rows) => {
        if (err2) return res.status(500).json({ error: 'Database error' });
        res.json({
          data: rows.map(formatRow),
          pagination: {
            page,
            limit,
            total: countRow.total,
            totalPages: Math.ceil(countRow.total / limit) || 1
          }
        });
      }
    );
  });
});

app.get('/internships/:id', (req, res) => {
  db.get('SELECT * FROM internships WHERE id = ?', [req.params.id], (err, row) => {
    if (err) return res.status(500).json({ error: 'Database error' });
    if (!row) return res.status(404).json({ error: 'Internship not found' });
    res.json({ data: formatRow(row) });
  });
});

app.post('/internships', (req, res) => {
  const errors = validatePayload(req.body, false);
  if (errors.length) return res.status(400).json({ errors });

  const { id, title, domain, mode, location, skills, openings } = req.body;
  db.run(
    'INSERT INTO internships (id, title, domain, mode, location, skills, openings) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [id.trim(), title.trim(), domain.trim(), mode.trim(), location.trim(), JSON.stringify(skills), openings],
    function (err) {
      if (err) {
        if (err.message && err.message.includes('UNIQUE')) {
          return res.status(409).json({ error: 'Internship with this id already exists' });
        }
        return res.status(500).json({ error: 'Database error' });
      }
      res.status(201).json({
        data: { id: id.trim(), title: title.trim(), domain: domain.trim(), mode: mode.trim(), location: location.trim(), skills, openings }
      });
    }
  );
});

app.put('/internships/:id', (req, res) => {
  const errors = validatePayload(req.body, true);
  if (errors.length) return res.status(400).json({ errors });

  db.get('SELECT * FROM internships WHERE id = ?', [req.params.id], (err, existing) => {
    if (err) return res.status(500).json({ error: 'Database error' });
    if (!existing) return res.status(404).json({ error: 'Internship not found' });

    const current = formatRow(existing);
    const updated = {
      id: current.id,
      title: req.body.title !== undefined ? req.body.title.trim() : current.title,
      domain: req.body.domain !== undefined ? req.body.domain.trim() : current.domain,
      mode: req.body.mode !== undefined ? req.body.mode.trim() : current.mode,
      location: req.body.location !== undefined ? req.body.location.trim() : current.location,
      skills: req.body.skills !== undefined ? req.body.skills : current.skills,
      openings: req.body.openings !== undefined ? req.body.openings : current.openings
    };

    db.run(
      'UPDATE internships SET title = ?, domain = ?, mode = ?, location = ?, skills = ?, openings = ? WHERE id = ?',
      [updated.title, updated.domain, updated.mode, updated.location, JSON.stringify(updated.skills), updated.openings, req.params.id],
      (err2) => {
        if (err2) return res.status(500).json({ error: 'Database error' });
        res.json({ data: updated });
      }
    );
  });
});

app.delete('/internships/:id', (req, res) => {
  db.run('DELETE FROM internships WHERE id = ?', [req.params.id], function (err) {
    if (err) return res.status(500).json({ error: 'Database error' });
    if (this.changes === 0) return res.status(404).json({ error: 'Internship not found' });
    res.status(200).json({ deleted: true, id: req.params.id });
  });
});

initDb()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });