import type { Metadata } from "next";
import { RevenueView } from "./RevenueView";

export const metadata: Metadata = { title: "รายได้ · HHH Admin" };

export default function RevenuePage() {
  return <RevenueView />;
}
