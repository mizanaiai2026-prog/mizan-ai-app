import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data, error } = await supabase
      .from("profiles")
      .select("id, email, full_name, role, plan, plan_expires_at, ai_requests_used, app_data")
      .eq("id", user.id)
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      profile: {
        id: data.id,
        email: data.email || user.email || "",
        full_name: data.full_name || "مستخدم ميزان",
        role: data.role || "user",
        plan: data.plan || "free",
        plan_expires_at: data.plan_expires_at || null,
        ai_requests_used: Number(data.ai_requests_used) || 0,
      },
      appData: data.app_data || {},
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Server error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const appData = body?.appData || {};
    const fullName = body?.fullName ? String(body.fullName).trim() : undefined;

    const updatePayload: Record<string, any> = {
      app_data: appData,
      updated_at: new Date().toISOString(),
    };
    if (fullName) {
      updatePayload.full_name = fullName;
    }

    const { error } = await supabase
      .from("profiles")
      .update(updatePayload)
      .eq("id", user.id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Server error" }, { status: 500 });
  }
}
