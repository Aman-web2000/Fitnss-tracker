import "server-only";
import { isoSeconds, pickShort, searchQuery, VIDEO_MAX_AGE_DAYS, VIDEO_RULES, type VideoStats } from "@/domain/guide";
import { env } from "@/env";
import { saveGuideVideo } from "./commands";
import { getGuideVideo } from "./queries";

/** The fields we read from the API; all optional because it is untrusted JSON. */
interface YtVideo {
  id?: string;
  statistics?: { viewCount?: string; likeCount?: string };
  contentDetails?: { duration?: string };
  status?: { embeddable?: boolean };
  snippet?: { publishedAt?: string; title?: string; channelId?: string };
}
interface YtChannel {
  id?: string;
  statistics?: { subscriberCount?: string; hiddenSubscriberCount?: boolean };
}

const API = "https://www.googleapis.com/youtube/v3";
const DAY = 864e5;

async function get(path: string, params: Record<string, string>) {
  const url = `${API}/${path}?${new URLSearchParams({ ...params, key: env.YOUTUBE_API_KEY! })}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`YouTube ${path} ${res.status}`);
  return res.json();
}

/** Search costs 100 quota units; the video and channel lookups 1 each (free tier: 10,000 a day). */
async function search(phrase: string, since: Date | null): Promise<string | null> {
  const found = await get("search", {
    part: "id",
    q: searchQuery(phrase),
    type: "video",
    videoDuration: "short",
    videoEmbeddable: "true",
    safeSearch: "strict",
    relevanceLanguage: "en",
    order: "relevance", // viewCount ordering pulled in popular but off-topic clips
    maxResults: "25",
    ...(since ? { publishedAfter: since.toISOString() } : {}),
  });
  const ids: string[] = (found.items ?? []).map((i: { id?: { videoId?: string } }) => i.id?.videoId).filter(Boolean);
  if (!ids.length) return null;
  const videos: YtVideo[] = (await get("videos", { part: "statistics,contentDetails,status,snippet", id: ids.join(",") })).items ?? [];
  const channelIds = [...new Set(videos.map((v) => v.snippet?.channelId).filter((c): c is string => !!c))];
  const channels: YtChannel[] = channelIds.length ? ((await get("channels", { part: "statistics", id: channelIds.join(",") })).items ?? []) : [];
  const subs = new Map(channels.map((c) => [c.id, c.statistics?.hiddenSubscriberCount ? 0 : Number(c.statistics?.subscriberCount ?? 0)]));
  return pickShort(
    videos.map((v): VideoStats => ({
      id: String(v.id),
      title: String(v.snippet?.title ?? ""),
      views: Number(v.statistics?.viewCount ?? 0),
      likes: Number(v.statistics?.likeCount ?? 0),
      subs: subs.get(v.snippet?.channelId) ?? 0,
      seconds: isoSeconds(String(v.contentDetails?.duration ?? "")),
      embeddable: v.status?.embeddable === true,
      published: String(v.snippet?.publishedAt ?? ""),
    })),
    phrase,
  );
}

/**
 * Video id for a guide's search words, cached in Postgres for ~6 months.
 * Prefers Shorts from the last 2 years; falls back to any year. null = show the search link.
 */
export async function guideVideo(phrase: string): Promise<string | null> {
  const key = `${VIDEO_RULES}:${phrase}`;
  const cached = await getGuideVideo(key);
  const fresh = cached && Date.now() - cached.fetchedAt.getTime() < VIDEO_MAX_AGE_DAYS * DAY;
  if (fresh || !env.YOUTUBE_API_KEY) return cached?.videoId ?? null;
  try {
    const id = (await search(phrase, new Date(Date.now() - 730 * DAY))) ?? (await search(phrase, null));
    await saveGuideVideo(key, id);
    return id;
  } catch (e) {
    console.error("[youtube]", e);
    return cached?.videoId ?? null; // keep the old pick if the refresh fails (e.g. quota)
  }
}
