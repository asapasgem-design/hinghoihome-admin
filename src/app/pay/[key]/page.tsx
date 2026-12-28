import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/ui";
import { PayView } from "./PayView";

export const metadata: Metadata = { title: "ชำระเงิน · Hinghoihome" };

// key อ่านด้วย useParams ฝั่ง client เหมือนหน้าแก้ไขแพ็กเกจ → ต้องอยู่ใน Suspense
export default function PayPage() {
  return (
    <Suspense fallback={<LoadingState label="กำลังโหลดแพ็กเกจ…" rows={6} />}>
      <PayView />
    </Suspense>
  );
}
