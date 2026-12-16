import type { CSSProperties } from 'react';

// แปลงสตริง CSS แบบ inline ("a: b; c-d: e") ให้เป็น style object ของ React
// ใช้เพื่อคงสไตล์ให้ตรงกับงานดีไซน์ต้นฉบับทุกจุด
const cache = new Map<string, CSSProperties>();

export function sx(str?: string | null): CSSProperties | undefined {
  if (!str) return undefined;
  const hit = cache.get(str);
  if (hit) return hit;
  const out: Record<string, string> = {};
  for (const part of str.split(';')) {
    const i = part.indexOf(':');
    if (i < 0) continue;
    const prop = part.slice(0, i).trim();
    const val = part.slice(i + 1).trim();
    if (!prop) continue;
    const key = prop.startsWith('--')
      ? prop
      : prop
          .replace(/^-(webkit|moz|ms)-/, (_m, v: string) => v.charAt(0).toUpperCase() + v.slice(1) + '-')
          .replace(/-([a-z])/g, (_m, c: string) => c.toUpperCase());
    out[key] = val;
  }
  const style = out as CSSProperties;
  cache.set(str, style);
  return style;
}
