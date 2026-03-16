import { Shield, ToggleLeft, ToggleRight } from "lucide-react";
import { getUsers, toggleUserActive, updateUserRole } from "@/server/actions/users.actions";
import DataTable from "@/components/admin/DataTable";
import Badge from "@/components/ui/Badge";
import { formatDate } from "@/lib/utils";
import Card from "@/components/ui/Card";

type UserRole = "ADMIN" | "AUTHOR" | "READER";

type UserRow = {
  id: string;
  name: string | null;
  email: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
};

export default async function AdminUsersPage() {
  const result = await getUsers(1, 100);

  if (!result.success) {
    return <Card className="p-4 text-red-300">{result.error}</Card>;
  }

  const users = result.data.data as UserRow[];

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Quản lý người dùng</h1>

      <DataTable<UserRow>
        data={users}
        columns={[
          {
            key: "name",
            header: "Người dùng",
            render: (user) => (
              <div>
                <p className="font-medium text-gray-100">{user.name || "Chưa đặt tên"}</p>
                <p className="text-xs text-gray-400">{user.email}</p>
              </div>
            ),
          },
          {
            key: "role",
            header: "Vai trò",
            render: (user) => (
              <Badge variant={user.role === "ADMIN" ? "premium" : "default"}>{user.role}</Badge>
            ),
          },
          {
            key: "status",
            header: "Trạng thái",
            render: (user) =>
              user.is_active ? <Badge variant="published">Đang hoạt động</Badge> : <Badge variant="draft">Giới hạn</Badge>,
          },
          {
            key: "created_at",
            header: "Ngày tạo",
            render: (user) => formatDate(user.created_at),
          },
          {
            key: "actions",
            header: "Thao tác",
            render: (user) => (
              <div className="flex items-center gap-2">
                <form
                  action={async () => {
                    "use server";
                    const nextRole: UserRole = user.role === "ADMIN" ? "READER" : "ADMIN";
                    await updateUserRole(user.id, nextRole);
                  }}
                >
                  <button className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2 py-1 text-xs text-gray-300 hover:border-violet-400/50">
                    <Shield className="h-3.5 w-3.5" /> Đổi vai trò
                  </button>
                </form>

                <form
                  action={async () => {
                    "use server";
                    await toggleUserActive(user.id);
                  }}
                >
                  <button className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2 py-1 text-xs text-gray-300 hover:border-violet-400/50">
                    {user.is_active ? <ToggleRight className="h-3.5 w-3.5" /> : <ToggleLeft className="h-3.5 w-3.5" />}
                    {user.is_active ? "Vô hiệu hóa" : "Kích hoạt"}
                  </button>
                </form>
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}
