import { AuthForm } from "@/components/auth-form";

export const metadata = { title: "Регистрация | Listory" };

export default function Page() {
  return <AuthForm mode="sign-up" />;
}
