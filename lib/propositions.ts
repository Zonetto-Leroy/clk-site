/** Propositions / corrections des membres, stockées dans une base Notion (colonnes "Nom" = titre, "Texte" = description). */
const NOTION_API = "https://api.notion.com/v1";
const TEXT_PROPERTY = "Texte";

export const MAX_TITLE_LENGTH = 120;
export const MAX_DESCRIPTION_LENGTH = 2000; // limite Notion par bloc de texte

export type Proposition = { id: string; title: string; description: string; createdAt: string };

type RichText = { plain_text: string }[];
type NotionPage = {
  id: string;
  created_time: string;
  properties: Record<string, { type: string; title?: RichText; rich_text?: RichText }>;
};

const toText = (parts: RichText | undefined) => (parts ?? []).map((p) => p.plain_text).join("");

async function notion<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${NOTION_API}${path}`, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: `Bearer ${process.env.NOTION_TOKEN}`,
      "Notion-Version": "2025-09-03",
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Notion ${path} : ${res.status} ${await res.text()}`);
  return res.json();
}

/** Une base Notion contient une ou plusieurs sources de données ; les lignes sont dans la première. */
async function getDataSourceId(): Promise<string | null> {
  const databaseId = process.env.NOTION_DATABASE_ID;
  if (!process.env.NOTION_TOKEN || !databaseId) return null;
  const db = await notion<{ data_sources: { id: string }[] }>(`/databases/${databaseId}`);
  return db.data_sources[0]?.id ?? null;
}

/** Retourne null si Notion n'est pas configuré ou ne répond pas. */
export async function listPropositions(): Promise<Proposition[] | null> {
  try {
    const dataSourceId = await getDataSourceId();
    if (!dataSourceId) return null;
    // shortcut: 100 dernières propositions affichées, paginer avec start_cursor si la base dépasse (tout reste visible dans Notion)
    const { results } = await notion<{ results: NotionPage[] }>(`/data_sources/${dataSourceId}/query`, {
      sorts: [{ timestamp: "created_time", direction: "descending" }],
      page_size: 100,
    });
    return results.map((page) => ({
      id: page.id,
      title: toText(Object.values(page.properties).find((p) => p.type === "title")?.title),
      description: toText(page.properties[TEXT_PROPERTY]?.rich_text),
      createdAt: page.created_time,
    }));
  } catch (err) {
    console.error("[propositions] lecture impossible :", err);
    return null;
  }
}

export async function createProposition(title: string, description: string): Promise<boolean> {
  try {
    const dataSourceId = await getDataSourceId();
    if (!dataSourceId) return false;
    await notion("/pages", {
      parent: { type: "data_source_id", data_source_id: dataSourceId },
      properties: {
        title: { title: [{ text: { content: title } }] }, // "title" = identifiant de la colonne titre, quel que soit son nom
        [TEXT_PROPERTY]: { rich_text: [{ text: { content: description } }] },
      },
    });
    return true;
  } catch (err) {
    console.error("[propositions] envoi impossible :", err);
    return false;
  }
}
