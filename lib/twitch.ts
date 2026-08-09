export type TwitchLiveStatus = {
  isLive: boolean;
  title?: string;
  viewerCount?: number;
  thumbnailUrl?: string;
  channelLogin: string;
};

async function getTwitchAppToken(clientId: string, clientSecret: string): Promise<string | null> {
  const res = await fetch("https://id.twitch.tv/oauth2/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "client_credentials",
    }),
    next: { revalidate: 3000 }, // les tokens app Twitch durent ~60 jours, largement le temps de revalider
  });
  if (!res.ok) return null;
  const data = await res.json();
  return data.access_token as string;
}

/**
 * Statut "en direct" d'une chaîne Twitch. Retourne null tant que TWITCH_CLIENT_ID,
 * TWITCH_CLIENT_SECRET et TWITCH_CHANNEL_LOGIN ne sont pas configurés — le widget
 * qui l'utilise reste alors simplement invisible, comme le reste des fonctionnalités
 * optionnelles du site.
 */
export async function fetchTwitchLiveStatus(): Promise<TwitchLiveStatus | null> {
  const clientId = process.env.TWITCH_CLIENT_ID;
  const clientSecret = process.env.TWITCH_CLIENT_SECRET;
  const channelLogin = process.env.TWITCH_CHANNEL_LOGIN;
  if (!clientId || !clientSecret || !channelLogin) return null;

  const token = await getTwitchAppToken(clientId, clientSecret);
  if (!token) return null;

  const res = await fetch(
    `https://api.twitch.tv/helix/streams?user_login=${encodeURIComponent(channelLogin)}`,
    {
      headers: { "Client-Id": clientId, Authorization: `Bearer ${token}` },
      next: { revalidate: 60 },
    }
  );
  if (!res.ok) return null;

  const data = await res.json();
  const stream = data.data?.[0];
  if (!stream) return { isLive: false, channelLogin };

  return {
    isLive: true,
    title: stream.title,
    viewerCount: stream.viewer_count,
    thumbnailUrl: (stream.thumbnail_url as string).replace("{width}", "440").replace("{height}", "248"),
    channelLogin,
  };
}
