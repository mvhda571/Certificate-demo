// app_ai_usage uchun xotiradagi soxta SQL (server/tutor/quota.mjs dagi so'rovlarni taqlid qiladi).
export function fakeUsageSql() {
  const rows = new Map();
  const key = (id, day, kind) => `${id}|${day}|${kind}`;
  const sql = async (strings, ...values) => {
    const text = strings.join('?').trim();
    if (text.includes('CREATE TABLE')) return [];
    if (text.startsWith('SELECT count FROM app_ai_usage')) {
      const [id, day, kind] = values;
      return rows.has(key(id, day, kind)) ? [{ count: rows.get(key(id, day, kind)) }] : [];
    }
    if (text.startsWith('SELECT student_id, count')) {
      const [day, ids] = values;
      return ids.filter((id) => rows.has(key(id, day, 'tutor'))).map((id) => ({ student_id: id, count: rows.get(key(id, day, 'tutor')) }));
    }
    if (text.includes('INSERT INTO app_ai_usage')) {
      const [id, day, kind, limit] = values;
      const k = key(id, day, kind);
      if (!rows.has(k)) { rows.set(k, 1); return [{ count: 1 }]; }
      if (rows.get(k) >= limit) return [];
      rows.set(k, rows.get(k) + 1);
      return [{ count: rows.get(k) }];
    }
    if (text.startsWith('UPDATE app_ai_usage')) {
      const [id, day, kind] = values;
      const k = key(id, day, kind);
      if (rows.has(k)) rows.set(k, Math.max(0, rows.get(k) - 1));
      return [];
    }
    throw new Error(`fakeUsageSql: kutilmagan so'rov: ${text}`);
  };
  sql.rows = rows;
  return sql;
}
