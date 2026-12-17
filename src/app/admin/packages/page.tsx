import type { Metadata } from "next";
import { PackagesView } from "./PackagesView";

export const metadata: Metadata = { title: "แพ็กเกจและสิทธิ์ · HHH Admin" };

export default function PackagesPage() {
  return <PackagesView />;
}
