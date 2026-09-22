import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  computeTopRole,
  discordAvatarUrl,
  exchangeCodeForTokenWithRedirect,
  fetchDiscordUser,
  fetchGuildRoles,
  fetchGuildMember,
  fetchMemberNick,
  roleColorToHex,
} from "@/lib/discord";
import { createSessionToken, type SessionRole } from "@/lib/auth";

const STATE_COOKIE_NAME = "clk_oauth_state_desktop";

/** Petite page HTML de retour vers l'appli, brandee CLK — pas besoin de tirer tout le CSS du site pour ça. */
function handoffPage(opts: { ok: true; deepLink: string } | { ok: false; message: string }) {
  const body = opts.ok
    ? `
      <p class="title">Connexion réussie</p>
      <p class="sub">Retour vers California Law Keepers…</p>
      <a class="btn" id="openBtn" href="${opts.deepLink}">Ouvrir l'application</a>
      <p class="hint">Rien ne se passe ? Clique sur le bouton ci-dessus.</p>
      <script>
        window.location.href = ${JSON.stringify(opts.deepLink)};
      </script>
    `
    : `
      <p class="title">Échec de connexion</p>
      <p class="sub">${opts.message}</p>
    `;

  return `<!doctype html>
<html lang="fr"><head><meta charset="UTF-8" />
<title>California Law Keepers</title>
<style>
  * { margin:0; padding:0; box-sizing:border-box; }
  html,body { height:100%; background:#0a1f44; color:#fff; font-family:"Segoe UI",Arial,sans-serif; }
  body { display:flex; align-items:center; justify-content:center; text-align:center; }
  .card { padding:40px; }
  .title { font-size:1.3rem; font-weight:700; }
  .sub { margin-top:8px; color:rgba(255,255,255,0.7); }
  .btn { display:inline-block; margin-top:22px; padding:11px 22px; border-radius:999px; background:#d7263d; color:#fff; text-decoration:none; font-weight:600; font-size:0.9rem; }
  .hint { margin-top:14px; font-size:0.78rem; color:rgba(255,255,255,0.45); }
</style></head>
<body><div class="card">${body}</div></body></html>`;
}

function htmlResponse(html: string) {
  return new NextResponse(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const error = searchParams.get("error");

  const cookieStore = await cookies();
  const expectedState = cookieStore.get(STATE_COOKIE_NAME)?.value;

  if (error) {
    return htmlResponse(handoffPage({ ok: false, message: `Discord a refusé la connexion (${error}).` }));
  }
  if (!code || !state || !expectedState || state !== expectedState) {
    return htmlResponse(handoffPage({ ok: false, message: "Session de connexion invalide, réessaie depuis l'application." }));
  }

  try {
    const redirectUri = process.env.DISCORD_DESKTOP_REDIRECT_URI!;
    const tokenData = await exchangeCodeForTokenWithRedirect(code, redirectUri);
    const user = await fetchDiscordUser(tokenData.access_token);
    const member = await fetchGuildMember(tokenData.access_token);
    const memberRoleIds = member?.roleIds ?? null;
    const nick = memberRoleIds !== null ? await fetchMemberNick(user.id) : null;

    let roles: SessionRole[] = [];
    let topRole: SessionRole | null = null;

    if (memberRoleIds && memberRoleIds.length) {
      const guildRoles = await fetchGuildRoles();
      const roleById = new Map(guildRoles.map((r) => [r.id, r]));

      roles = memberRoleIds
        .map((id) => roleById.get(id))
        .filter((r): r is NonNullable<typeof r> => Boolean(r) && !r!.managed)
        .sort((a, b) => b.position - a.position)
        .map((r) => ({ id: r.id, name: r.name, color: roleColorToHex(r.color), position: r.position }));

      const top = computeTopRole(memberRoleIds, guildRoles);
      topRole = top ? { id: top.id, name: top.name, color: roleColorToHex(top.color), position: top.position } : null;
    }

    const token = await createSessionToken({
      discordId: user.id,
      username: user.username,
      displayName: nick || user.global_name || user.username,
      avatarUrl: discordAvatarUrl(user),
      isMember: memberRoleIds !== null,
      roles,
      topRole,
    });

    const response = htmlResponse(
      handoffPage({ ok: true, deepLink: `clkapp://auth?token=${encodeURIComponent(token)}` })
    );
    response.cookies.delete(STATE_COOKIE_NAME);
    return response;
  } catch (err) {
    console.error("[auth/desktop/callback] échec :", err);
    return htmlResponse(handoffPage({ ok: false, message: "Erreur serveur pendant la connexion, réessaie." }));
  }
}
