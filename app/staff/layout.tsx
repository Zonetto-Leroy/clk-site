import { getSession, isStaff } from "@/lib/auth";
import StaffSidebar from "./StaffSidebar";

export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();

  if (!isStaff(session)) {
    return <>{children}</>;
  }

  return (
    <div className="mx-auto flex max-w-7xl flex-col md:flex-row">
      <StaffSidebar />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
