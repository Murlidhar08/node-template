export interface AuditLogEntry {
  actorId?: string | null;
  actorEmail?: string | null;
  action: string;
  targetId?: string | null;
  ipAddress?: string | null;
  metadata?: Record<string, unknown>;
  timestamp?: Date;
}

export async function logAudit(entry: AuditLogEntry): Promise<void> {
  const timestamp = entry.timestamp || new Date();
  const logPayload = {
    level: "AUDIT",
    timestamp: timestamp.toISOString(),
    action: entry.action,
    actorId: entry.actorId || "system",
    actorEmail: entry.actorEmail || undefined,
    targetId: entry.targetId || undefined,
    ipAddress: entry.ipAddress || undefined,
    metadata: entry.metadata || {},
  };

  console.info(`[AUDIT] ${JSON.stringify(logPayload)}`);
}
