const db = require('../config/ket_noi_co_so_du_lieu');

async function logActivity(userId, action, entityType = null, entityId = null, detail = null) {
  try {
    await db.execute(
      'INSERT INTO activity_logs (user_id, action, entity_type, entity_id, detail) VALUES (?, ?, ?, ?, ?)',
      [userId || null, action, entityType, entityId || null, detail ? String(detail).slice(0, 1000) : null]
    );
  } catch {
    // Non-blocking audit log
  }
}

module.exports = { logActivity };
