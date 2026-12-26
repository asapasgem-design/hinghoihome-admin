import type { Metadata } from "next";
import { PackagesView } from "./PackagesView";

export const metadata: Metadata = { title: "จัดการแพ็กเกจ · HHH Admin" };

export default function PackagesPage() {
  return <PackagesView />;
}
