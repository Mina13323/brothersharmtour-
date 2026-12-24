import StaffManager from "@/components/admin/StaffManager";
import { requireAdmin } from "@/lib/auth";
import { allStaff } from "@/lib/store/staff";

export const dynamic = "force-dynamic";

export default async function AdminTeamPage() {
  await requireAdmin();
  const staff = allStaff().map(({ passwordHash, ...rest }) => {
    void passwordHash;
    return rest;
  });

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-white">Team & roles</h1>
        <p className="mt-1 text-sm text-stone-400">
          Give content people their own login. A blog writer and an SEO editor can work without ever touching bookings, prices or settings.
        </p>
      </header>
      <StaffManager initialStaff={staff} />
    </div>
  );
}
