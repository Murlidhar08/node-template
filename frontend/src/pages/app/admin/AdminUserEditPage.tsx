import { useParams } from "react-router-dom";
import { LoadingScreen } from "@/components/loading-screen";
import { UserProfileHeader } from "@/components/user/user-profile-header";
import { useUserById } from "@/hooks/queries/user";
import NotFoundPage from "@/pages/NotFoundPage";
import UserForm from "./user/components/user-form";

export function AdminUserEditPage() {
  const { userId = "" } = useParams();
  const { data: user, isLoading } = useUserById(userId);

  if (isLoading) return <LoadingScreen />;
  if (!user) return <NotFoundPage />;

  return (
    <div className="flex-1 min-h-screen bg-background/50 p-4 sm:p-8 lg:p-12 overflow-y-auto">
      <div className="max-w-5xl mx-auto space-y-12 animate-in fade-in slide-in-from-top-4 duration-500">
        <UserProfileHeader user={user} isEditing={true} />
        <UserForm initialData={user} />
      </div>
    </div>
  );
}
