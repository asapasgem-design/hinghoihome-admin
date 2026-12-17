"use client";

import { useCallback, useEffect, useState } from "react";

type Result<T> = { ok: true; data: T } | { ok: false; error: Error };

type State<T> =
  | { status: "loading"; data?: undefined; error?: undefined }
  | { status: "error"; data?: undefined; error: Error }
  | { status: "success"; data: T; error?: undefined };

/**
 * โหลดข้อมูลจาก data layer พร้อม loading / error state
 * `deps` ต้องเป็นค่าที่ serialize ได้ (เช่น id) — เปลี่ยนเมื่อไรจะโหลดใหม่
 */
export function useQuery<T>(fetcher: () => Promise<T>, deps: readonly unknown[] = []) {
  const [nonce, setNonce] = useState(0);
  const key = JSON.stringify([deps, nonce]);
  const [settled, setSettled] = useState<{ key: string; result: Result<T> } | null>(null);

  useEffect(() => {
    let alive = true;
    fetcher().then(
      (data) => alive && setSettled({ key, result: { ok: true, data } }),
      (e: unknown) =>
        alive && setSettled({ key, result: { ok: false, error: e instanceof Error ? e : new Error(String(e)) } }),
    );
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);

  let state: State<T> = { status: "loading" };
  if (settled?.key === key) {
    state = settled.result.ok
      ? { status: "success", data: settled.result.data }
      : { status: "error", error: settled.result.error };
  }
  return { ...state, reload };
}
