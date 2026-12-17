import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/ui";
import { PackageEditView } from "../PackageEditView";

export const metadata: Metadata = { title: "สร้างแพ็กเกจใหม่ · HHH Admin" };

export default function NewPackagePage() {
  return (
    <Suspense fallback={<LoadingState label="กำลังโหลดแพ็กเกจ…" rows={6} />}>
      <PackageEditView mode="new" />
    </Suspense>
  );
}
