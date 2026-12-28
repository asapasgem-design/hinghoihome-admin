import "./admin.css";
import AdminShell from "./AdminShell";

export default function AdminGroupLayout({ children }: { children: React.ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
