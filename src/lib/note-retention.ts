export const NOTE_RETENTION_DAYS = 7;

const DAY_IN_MS = 24 * 60 * 60 * 1000;

export function getNoteExpiryCutoff(now = new Date()) {
  return new Date(now.getTime() - NOTE_RETENTION_DAYS * DAY_IN_MS);
}

export function isNoteExpired(createdAt: string, now = new Date()) {
  return new Date(createdAt).getTime() <= getNoteExpiryCutoff(now).getTime();
}
