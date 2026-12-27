import { AuthForm } from "@/components/auth-form";

export const metadata = { title: "Вход | Listory" };

export default function Page() {
  return <AuthForm mode="sign-in" />;
}
