import { query } from '../config/db.js';

export async function recordAuditLog({
  actorId = null,
  action,
  entityType,
  entityId = null,
  details = {},
  ipAddress = null,
  client = null,
}) {
  const executor = client || { query };
  try {
    await executor.query(
      `INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, details, ip_address)
       VALUES ($1, $2, $3, $4, $5::jsonb, $6)`,
      [
        actorId,
        action,
        entityType,
        entityId ? String(entityId) : null,
        JSON.stringify(details || {}),
        ipAddress,
      ]
    );
  } catch (err) {
    console.error('[AuditLog] Failed to write audit log:', err.message);
  }
}
