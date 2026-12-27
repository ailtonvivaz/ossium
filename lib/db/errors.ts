/** Detect Postgres unique_violation (and common driver / ORM shapes). */
export function isUniqueViolation(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const e = err as {
    code?: string;
    cause?: { code?: string };
    message?: string;
  };
  if (e.code === "23505") return true;
  if (e.cause?.code === "23505") return true;
  const msg = (e.message || "").toLowerCase();
  return (
    msg.includes("unique") ||
    msg.includes("duplicate key") ||
    msg.includes("already exists")
  );
}
