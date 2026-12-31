import { getAuth } from "@/lib/auth";

export async function GET(request: Request) {
  const session = await getAuth().api.getSession({ headers: request.headers });
  return Response.json({
    hasSession: Boolean(session),
    user: session
      ? {
          id: session.user.id,
          email: session.user.email,
          role: session.user.role,
          status: session.user.status,
        }
      : null,
  }, {
    headers: { "Cache-Control": "no-store" },
  });
}
