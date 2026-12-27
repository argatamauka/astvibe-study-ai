import { jsonError, HttpError } from "@/lib/api/http";
import { requireUserContext } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { context, userId, user } = await requireUserContext(request);
    const [xpResult, streakResult] = await Promise.all([
      context.supabase
        .from("ast_study_ai_xp_events")
        .select("points,event_type,source_id,created_at")
        .order("created_at", { ascending: false })
        .limit(1000),
      context.supabase
        .from("ast_study_ai_streaks")
        .select("current_streak,longest_streak,total_active_days,last_active_date")
        .eq("user_id", userId)
        .maybeSingle(),
    ]);

    if (xpResult.error) {
      console.error("Dashboard XP query failed:", xpResult.error.code, xpResult.error.message);
      throw new HttpError(500, "Gagal memuat riwayat EXP.", "DASHBOARD_XP_FAILED");
    }
    if (streakResult.error) {
      console.error("Dashboard streak query failed:", streakResult.error.code, streakResult.error.message);
      throw new HttpError(500, "Gagal memuat streak belajar.", "DASHBOARD_STREAK_FAILED");
    }

    const events = Array.isArray(xpResult.data) ? xpResult.data : [];
    const xpTotal = events.reduce((total, event) => total + Math.max(0, Number(event.points) || 0), 0);
    const metadata = user.user_metadata || {};
    const fullName = String(metadata.full_name || metadata.name || user.email || "Mahasiswa");
    const avatarUrl = String(metadata.avatar_url || metadata.picture || "");

    return Response.json({
      profile: { id: userId, full_name: fullName, email: user.email || "", avatar_url: avatarUrl },
      xp_total: xpTotal,
      xp_events: events.slice(0, 8),
      streak: streakResult.data || {
        current_streak: 0,
        longest_streak: 0,
        total_active_days: 0,
        last_active_date: null,
      },
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return jsonError(error);
  }
}
