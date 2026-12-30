import { json, errResponse } from "@/lib/http";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const user = await requireAdmin(req);
    return json({ uid: user.uid, email: user.email, admin: true });
  } catch (e) {
    return errResponse(e);
  }
}
