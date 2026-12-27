import { AuthForm } from "@/components/auth-form";

export const metadata = { title: "Новый пароль | Listory" };

export default function Page() {
  return <AuthForm mode="reset" />;
}
