import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/ui";
import { PackageEditView } from "../PackageEditView";

export const metadata: Metadata = { title: "แก้ไขแพ็กเกจ · HHH Admin" };

// key อ่านด้วย useParams ฝั่ง client (data layer เป็น mock ใน browser) → ต้องอยู่ใน Suspense
export default function EditPackagePage() {
  return (
    <Suspense fallback={<LoadingState label="กำลังโหลดแพ็กเกจ…" rows={6} />}>
      <PackageEditView mode="edit" />
    </Suspense>
  );
}
