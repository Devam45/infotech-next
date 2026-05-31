import { signOutAction } from "@/app/(admin)/(auth-actions)/actions";
import { Button } from "@/components/ui/button";

interface Props {
  userEmail: string;
}

export function AdminHeader({ userEmail }: Props) {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-gray-200 bg-white px-4 md:px-6">
      <div className="text-sm text-gray-700">
        <span className="hidden text-gray-500 sm:inline">Signed in as </span>
        <span className="font-medium">{userEmail}</span>
      </div>
      <form action={signOutAction}>
        <Button type="submit" variant="ghost" size="sm">
          Sign out
        </Button>
      </form>
    </header>
  );
}
