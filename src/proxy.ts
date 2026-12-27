import { auth } from "@/lib/auth/server";

export default auth.middleware({ loginUrl: "/auth/sign-in" });

// API routes check the session themselves and answer 401 instead of redirecting.
export const config = {
  matcher: ["/((?!api/|_next/static|_next/image|icons/|favicon.ico|sw.js|manifest.webmanifest).*)"],
};
