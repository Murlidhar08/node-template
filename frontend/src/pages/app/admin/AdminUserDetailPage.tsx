import { lazy, Suspense } from "react";
import { useParams } from "react-router-dom";
import { FileText, User as UserIcon } from "lucide-react";
import { LoadingScreen } from "@/components/loading-screen";
import AppTabs from "@/components/tab/app-tabs";
import { UserProfileHeader } from "@/components/user/user-profile-header";
import { useUserById, useUserDocuments } from "@/hooks/queries/user";
import NotFoundPage from "@/pages/NotFoundPage";
import GeneralTab from "./user/detail/components/general-tab";
import { UserHeader } from "./user/detail/components/user-header-action";

const DocumentTab = lazy(() => import("./user/components/document-tab"));

export function AdminUserDetailPage() {
  const { userId = "" } = useParams();
  const { data: user, isLoading } = useUserById(userId);
  const { data: documents = [] } = useUserDocuments(userId);

  if (isLoading) return <LoadingScreen />;
  if (!user) return <NotFoundPage />;

  const tabs = [
    {
      id: "general",
      label: "GENERAL",
      icon: <UserIcon size={18} />,
      content: <GeneralTab user={user} />,
    },
    {
      id: "documents",
      label: "DOCUMENT",
      icon: <FileText size={18} />,
      badgeCount: documents.length,
      content: (
        <Suspense fallback={<LoadingScreen />}>
          <DocumentTab userId={userId} />
        </Suspense>
      ),
    },
  ];

  return (
    <>
      <UserHeader userId={userId} hasImage={!!user.image} />
      <div className="min-h-full w-full bg-background max-w-7xl mx-auto">
        <UserProfileHeader user={user} />
        <AppTabs defaultTab="general" tabs={tabs} />
      </div>
    </>
  );
}
