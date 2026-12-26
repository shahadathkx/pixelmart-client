import AuthCallback from "@/components/auth-callback";

export default async function AuthCallbackPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string | string[] }>;
}) {
  const { redirect } = await searchParams;
  return <AuthCallback redirectTo={Array.isArray(redirect) ? redirect[0] : redirect} />;
}
