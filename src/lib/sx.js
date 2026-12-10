// แปลงสตริง CSS แบบ inline ("a: b; c-d: e") ให้เป็น object ของ React style
// ใช้เพื่อคงสไตล์ให้ตรงกับงานดีไซน์ต้นฉบับทุกจุด
const cache = new Map();

export function sx(str) {
  if (!str) return undefined;
  const hit = cache.get(str);
  if (hit) return hit;
  const out = {};
  for (const part of str.split(';')) {
    const i = part.indexOf(':');
    if (i < 0) continue;
    const prop = part.slice(0, i).trim();
    const val = part.slice(i + 1).trim();
    if (!prop) continue;
    const key = prop.startsWith('--')
      ? prop
      : prop.replace(/^-(webkit|moz|ms)-/, (_, v) => v.charAt(0).toUpperCase() + v.slice(1) + '-')
            .replace(/-([a-z])/g, (_, c) => c.toUpperCase());
    out[key] = val;
  }
  cache.set(str, out);
  return out;
}
