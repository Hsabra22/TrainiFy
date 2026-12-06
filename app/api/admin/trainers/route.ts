import type { NextRequest } from "next/server";
import { ApiError } from "@/lib/errors";
import { assertSameOrigin, handleRouteError, ok, parseBody } from "@/lib/http/api-response";
import { requireApiUser } from "@/lib/auth/session";
import { getAdminClient } from "@/lib/supabase/admin";
import { createAnonClient } from "@/lib/supabase/server";
import { SITE } from "@/lib/site";
import { createTrainerSchema } from "@/types/trainer.types";

/**
 * Admin: creates a trainer login and an approved trainer profile.
 * With a service-role key the login is created pre-confirmed; without it the
 * trainer receives Supabase's confirmation email (when email confirmation is on).
 */
export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req);
    const { db } = await requireApiUser(req, { roles: ["admin"] });
    const input = await parseBody(req, createTrainerSchema);
    const metadata = { full_name: input.fullName, username: input.username, phone: input.phone };

    let userId: string | null = null;
    let needsVerification = false;
    const admin = getAdminClient();
    if (admin) {
      const { data, error } = await admin.auth.admin.createUser({
        email: input.email,
        password: input.password,
        email_confirm: true,
        user_metadata: metadata,
      });
      if (error) throw new ApiError(/already/i.test(error.message) ? "An account with this email already exists." : error.message, 409);
      userId = data.user?.id ?? null;
    } else {
      const origin = req.headers.get("origin") ?? SITE.url;
      const { data, error } = await createAnonClient().auth.signUp({
        email: input.email,
        password: input.password,
        options: { data: metadata, emailRedirectTo: `${origin}/login?verified=1` },
      });
      if (error) throw new ApiError(/already/i.test(error.message) ? "An account with this email already exists." : error.message, 409);
      // Supabase hides existing emails by returning a user without identities.
      if (data.user && data.user.identities?.length === 0) throw new ApiError("An account with this email already exists.", 409);
      userId = data.user?.id ?? null;
      needsVerification = !data.session;
    }
    if (!userId) throw new ApiError("The trainer login could not be created.", 500);

    const { error: makeError } = await db.rpc("admin_make_trainer", {
      p_user: userId,
      p_bio: input.bio ?? "",
      p_headline: input.headline ?? "",
      p_years_experience: input.years_experience,
      p_specialty_ids: input.specialty_ids,
    });
    if (makeError) throw new ApiError(makeError.message, 400);

    return ok({ userId, needsVerification });
  } catch (error) {
    return handleRouteError(error);
  }
}
