import type { Feed, FeedFetchResult, FeedItem, FeedItemGuid } from "./simply-feed.types.js";
import { FeedItemTypes } from "./simply-feed.types.js";
import { isString } from "es-toolkit";
import { XMLParser } from "fast-xml-parser";
import { NodeHtmlMarkdown } from "node-html-markdown";
import { JSDOM } from "jsdom";
import { isArray } from "es-toolkit/compat";
import { HTTP_USER_AGENT } from "../config/constants.js";
import { generateId } from "../utils/id-utils.js";
import { RequestError } from "../core/error/request-error.js";
import { AppError } from "../core/error/app-error.js";
import { APP_ERROR_CODES } from "../core/error/app-error.types.js";
import { logger } from "../utils/logger.js";
import { getTableCustomTranslator } from "@crow-central-agency/shared";

const log = logger.child({ context: "feed-reader" });

const ACCEPT_ENCODING_HEADER = "gzip, deflate";
const FEED_ACCEPT_HEADER =
  "application/rss+xml, application/atom+xml, application/xml;q=0.9, text/xml;q=0.8, */*;q=0.1";
const PAGE_ACCEPT_HEADER = "text/html, application/xhtml+xml, */*;q=0.1";
const FETCH_FEED_TIMEOUT_MS = 15000;
const HTTP_STATUS_NOT_MODIFIED = 304;
const FEED_LINK_MIME_TYPES = new Set(["application/rss+xml", "application/atom+xml"]);
const PODCAST_ENCLOSURE_MIME_PREFIXES = ["audio/", "video/"];
const IMAGE_ENCLOSURE_MIME_PREFIX = "image/";
const ATTR_PREFIX = "@_";
const XMLNS_ATTR = "@_xmlns";

interface FeedEnclosure {
  url: string;
  type?: string;
}

interface FetchTextResult {
  response: Response;
  /** Undefined when the response status is not ok. */
  body?: string;
}

interface AtomLink {
  href: string;
  rel?: string;
  type?: string;
}

const ATOM_LINK_REL_ALTERNATE = "alternate";
const ATOM_LINK_REL_ENCLOSURE = "enclosure";

const XmlNamespaces = {
  Atom: "http://www.w3.org/2005/atom",
  Content: "http://purl.org/rss/1.0/modules/content/",
  Itunes: "http://www.itunes.com/dtds/podcast-1.0.dtd",
  GooglePlay: "http://www.google.com/schemas/play-podcasts/1.0",
  DC: "http://purl.org/dc/elements/1.1/",
  Media: "http://search.yahoo.com/mrss/",
} as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const XmlTags = {
  title: "title",
  subtitle: "subtitle",
  summary: "summary",
  link: "link",
  description: "description",
  language: "language",
  image: "image",
  url: "url",
  type: "type",
  author: "author",
  owner: "owner",
  pubDate: "pubDate",
  published: "published",
  updated: "updated",
  guid: "guid",
  copyright: "copyright",
  generator: "generator",
  creator: "creator",
  category: "category",
  categories: "categories",
  item: "item",
  entry: "entry",
  enclosure: "enclosure",
  duration: "duration",
  content: "content",
  thumbnail: "thumbnail",
  credit: "credit",
  encoded: "encoded",
  group: "group",
};

/**
 * Fetch the feed and update its metadata in place.
 * New validators are returned, not set on the feed: apply them only once the items are stored.
 */
export async function fetchItemsAndUpdateFeed(feed: Feed): Promise<FeedFetchResult> {
  try {
    const headers = new Headers({
      Accept: FEED_ACCEPT_HEADER,
      "Accept-Encoding": ACCEPT_ENCODING_HEADER,
      "User-Agent": HTTP_USER_AGENT,
    });
    if (feed.etag) {
      headers.set("If-None-Match", feed.etag);
    }

    if (feed.lastModified) {
      headers.set("If-Modified-Since", feed.lastModified);
    }

    const { response, body } = await fetchText(feed.feedUrl, headers);

    const isConditional = !!feed.etag || !!feed.lastModified;
    if (isConditional && response.status === HTTP_STATUS_NOT_MODIFIED) {
      feed.lastUpdateTime = Date.now();
      return { items: [] };
    }

    if (body === undefined) {
      throw new RequestError(`Fetch failed`, response.status);
    }

    const parser = new XMLParser({
      ignoreAttributes: false,
      attributeNamePrefix: ATTR_PREFIX,
      allowBooleanAttributes: true,
      parseAttributeValue: true,
      trimValues: true,
    });

    const parsed = parser.parse(body);

    let nsRoot: Record<string, unknown>;
    let channel: Record<string, unknown>;
    if (isRecord(parsed) && isRecord(parsed.rss) && isRecord(parsed.rss.channel)) {
      nsRoot = parsed.rss;
      channel = parsed.rss.channel;
    } else if (isRecord(parsed) && isRecord(parsed.feed)) {
      nsRoot = parsed.feed;
      channel = parsed.feed;
    } else {
      // RSS 1.0 (<rdf:RDF>) intentionally not supported — falls into this branch.
      throw new AppError("Invalid RSS/Atom feed format", APP_ERROR_CODES.FEED_INVALID);
    }

    const nsMap = getNamespacePrefixMap(nsRoot);
    const channelNSMap = getNamespacePrefixMap(channel);
    if (channelNSMap.size) {
      channelNSMap.forEach((value, key) => nsMap.set(key, value));
    }

    const link = getAlternateLink(channel) || getStringElement(channel, XmlTags.link);
    const imageUrl =
      getElementAttribute(channel, XmlTags.image, "url") ||
      getElementAttribute(channel, XmlTags.image, `${ATTR_PREFIX}href`) ||
      getElementAttribute(channel, XmlTags.image, `${ATTR_PREFIX}href`, nsMap, XmlNamespaces.Itunes);
    const author = getAuthor(channel, nsMap);

    feed.title =
      getElementAttribute(channel, XmlTags.title, "#text") ||
      getStringElement(channel, XmlTags.title) ||
      "Untitled Feed";
    feed.subtitle =
      getElementAttribute(channel, XmlTags.subtitle, "#text") || getStringElement(channel, XmlTags.subtitle) || "";
    feed.description =
      getElementAttribute(channel, XmlTags.description, "#text") ||
      getStringElement(channel, XmlTags.description) ||
      "";
    feed.language = getElement(channel, XmlTags.language);
    feed.link = link;
    feed.imageUrl = imageUrl;
    feed.author = author;
    feed.copyright = getElement(channel, XmlTags.copyright);
    feed.generator = getElement(channel, XmlTags.generator);
    feed.categories = extractCategories(channel, nsMap);

    // Extract feed items
    const nhm = new NodeHtmlMarkdown(
      {
        bulletMarker: "-",
        useInlineLinks: true,
      },
      { ...getTableCustomTranslator(3) }
    );
    const rawItems = channel[XmlTags.item] || channel[XmlTags.entry];
    const items = rawItems ? extractFeedItems(feed.id, rawItems, nsMap, nhm) : [];

    // Update feed timestamps based on items
    if (items.length > 0) {
      const publishedTimes = items.map((item) => item.publishedTime).filter((time) => time > 0);
      if (publishedTimes.length > 0) {
        feed.latestItemPublishedTime = Math.max(...publishedTimes);
        feed.firstItemPublishedTime = Math.min(...publishedTimes);
      }
    }

    feed.lastUpdateTime = Date.now();

    return {
      items,
      validators: {
        etag: response.headers.get("etag") ?? undefined,
        lastModified: response.headers.get("last-modified") ?? undefined,
      },
    };
  } catch (error) {
    if (error instanceof AppError || error instanceof RequestError) {
      throw error;
    }

    log.warn({ feedUrl: feed.feedUrl, error }, "Failed to fetch feed");
    throw new AppError(
      `Failed to fetch feed: ${error instanceof Error ? error.message : "Unknown error"}`,
      APP_ERROR_CODES.FEED_ERROR
    );
  }
}

/**
 * Fetch the page and extract feed URLs from <link rel="alternate"> tags.
 * Returns an empty array when the page advertises no feeds.
 * Throws on failure to fetch/parse the page.
 */
export async function discoverFeedCandidates(pageUrl: string): Promise<string[]> {
  try {
    const headers = new Headers({
      Accept: PAGE_ACCEPT_HEADER,
      "Accept-Encoding": ACCEPT_ENCODING_HEADER,
      "User-Agent": HTTP_USER_AGENT,
    });
    const { response, body } = await fetchText(pageUrl, headers);

    if (body === undefined) {
      throw new RequestError(`Fetch failed`, response.status);
    }

    const dom = new JSDOM(body);
    const linkElements = dom.window.document.querySelectorAll('link[rel~="alternate"]');
    const feedUrls: string[] = [];
    const seenUrls = new Set<string>();

    linkElements.forEach((element) => {
      const mimeType = element.getAttribute("type")?.trim().toLowerCase();
      if (!mimeType || !FEED_LINK_MIME_TYPES.has(mimeType)) {
        return;
      }

      const href = element.getAttribute("href")?.trim();
      if (!href) {
        return;
      }

      let feedUrl: string;
      try {
        feedUrl = new URL(href, pageUrl).toString();
      } catch {
        return;
      }

      if (seenUrls.has(feedUrl)) {
        return;
      }

      seenUrls.add(feedUrl);
      feedUrls.push(feedUrl);
    });

    return feedUrls;
  } catch (error) {
    if (error instanceof AppError || error instanceof RequestError) {
      throw error;
    }

    log.warn({ pageUrl, error }, "Failed to detect feeds");
    throw new AppError(
      `Failed to detect feeds: ${error instanceof Error ? error.message : "Unknown error"}`,
      APP_ERROR_CODES.FEED_ERROR
    );
  }
}

async function fetchText(url: string, headers: Headers): Promise<FetchTextResult> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), FETCH_FEED_TIMEOUT_MS);

  try {
    const response = await fetch(url, { headers, signal: controller.signal });
    const body = response.ok ? await response.text() : undefined;

    return { response, body };
  } finally {
    clearTimeout(timeoutId);
  }
}

function extractFeedItems(
  feedId: string,
  rawItems: unknown,
  nsMap: Map<string, string>,
  nhm: NodeHtmlMarkdown
): FeedItem[] {
  const items: FeedItem[] = [];
  const itemArray: Record<string, unknown>[] = Array.isArray(rawItems) ? rawItems : [rawItems];

  itemArray.forEach((item) => {
    if (!item) {
      return;
    }

    const enclosure = getEnclosure(item);
    const feedItemType = isPodcastEnclosure(enclosure) ? FeedItemTypes.Podcast : FeedItemTypes.Post;
    const enclosureUrl = feedItemType === FeedItemTypes.Podcast ? enclosure?.url : undefined;
    const guid = parseItemGuid(item);
    const link =
      getAlternateLink(item) ||
      getStringElement(item, XmlTags.link) ||
      (guid && guid.isLink ? guid.guid : undefined) ||
      enclosureUrl;
    const author = getAuthor(item, nsMap);
    const mediaRoot = getMediaRoot(item, nsMap);
    const imageUrl =
      getElementAttribute(mediaRoot, XmlTags.thumbnail, `${ATTR_PREFIX}url`, nsMap, XmlNamespaces.Media) ||
      getElementAttribute(mediaRoot, XmlTags.content, `${ATTR_PREFIX}url`, nsMap, XmlNamespaces.Media) ||
      getElementAttribute(item, XmlTags.image, `${ATTR_PREFIX}href`, nsMap, XmlNamespaces.Itunes) ||
      (isImageEnclosure(enclosure) ? enclosure.url : undefined);
    const title =
      getElementAttribute(item, XmlTags.title, "#text") || getStringElement(item, XmlTags.title) || "Untitled";
    const subtitle =
      getElementAttribute(item, XmlTags.subtitle, "#text") || getStringElement(item, XmlTags.subtitle) || "";
    const duration = parseDuration(
      getElement(item, XmlTags.duration) || getElement<string>(item, XmlTags.duration, nsMap, XmlNamespaces.Itunes)
    );
    const publishedTime = parseDate(
      getElement<string>(item, XmlTags.pubDate) ||
        getElement<string>(item, XmlTags.published) ||
        getElement<string>(item, XmlTags.updated)
    );
    const content = getElementAttribute(item, XmlTags.content, "#text");
    const encoded = getElementWithDefault(item, XmlTags.encoded, "", nsMap, XmlNamespaces.Content) || content || "";
    const description =
      getElementAttribute(item, XmlTags.description, "#text") ||
      getStringElement(item, XmlTags.description) ||
      getElementAttribute(item, XmlTags.summary, "#text") ||
      getStringElement(item, XmlTags.summary) ||
      getElementAttribute(mediaRoot, XmlTags.description, "#text", nsMap, XmlNamespaces.Media) ||
      getStringElement(mediaRoot, XmlTags.description, nsMap, XmlNamespaces.Media) ||
      "";
    const categories = extractCategories(item, nsMap);

    const mdContent = encoded ? nhm.translate(encoded) : "";
    const mdDesc = description ? nhm.translate(description) : "";

    // ignore item without link or without content and description for now
    if (!link || (!mdDesc && !mdContent)) {
      return;
    }

    const feedItem: FeedItem = {
      id: generateId(),
      feedId: feedId,
      feedItemType,
      title: nhm.translate(title),
      subtitle,
      description: mdDesc,
      author,
      link,
      content: mdContent,
      enclosureUrl,
      duration,
      imageUrl,
      categories,
      guid,
      publishedTime,
      lastUpdateTime: Date.now(),
    };

    items.push(feedItem);
  });

  return items;
}

function getAtomLinks(data: Record<string, unknown>, nsMap?: Map<string, string>, namespace?: string): AtomLink[] {
  const raw = getElement<unknown>(data, XmlTags.link, nsMap, namespace);
  if (!raw) {
    return [];
  }

  const linkTags = isArray(raw) ? raw : [raw];
  const links: AtomLink[] = [];
  for (const linkTag of linkTags) {
    if (!isRecord(linkTag)) {
      continue;
    }

    const href = linkTag[`${ATTR_PREFIX}href`];
    if (!isString(href)) {
      continue;
    }

    const rel = linkTag[`${ATTR_PREFIX}rel`];
    const type = linkTag[`${ATTR_PREFIX}type`];
    links.push({
      href,
      rel: isString(rel) ? rel : undefined,
      type: isString(type) ? type : undefined,
    });
  }

  return links;
}

function getAlternateLink(data: Record<string, unknown>): string | undefined {
  const links = getAtomLinks(data);
  const alternate = links.find((link) => !link.rel || link.rel === ATOM_LINK_REL_ALTERNATE);
  return alternate?.href;
}

function getAuthor(data: Record<string, unknown>, nsMap: Map<string, string>): string | undefined {
  return (
    getElement<string>(data, XmlTags.author, nsMap, XmlNamespaces.Itunes) ||
    getElement<string>(data, XmlTags.creator, nsMap, XmlNamespaces.DC) ||
    getElementAttribute<string>(data, XmlTags.author, "name") ||
    getStringElement(data, XmlTags.author)
  );
}

function getMediaRoot(data: Record<string, unknown>, nsMap: Map<string, string>): Record<string, unknown> {
  const group = getElement<unknown>(data, XmlTags.group, nsMap, XmlNamespaces.Media);
  return isRecord(group) ? group : data;
}

function getEnclosure(data: Record<string, unknown>): FeedEnclosure | undefined {
  const url = getElementAttribute<string>(data, XmlTags.enclosure, `${ATTR_PREFIX}url`);
  if (url) {
    const type = getElementAttribute<string>(data, XmlTags.enclosure, `${ATTR_PREFIX}type`);
    return { url, type };
  }

  const enclosureLink = getAtomLinks(data).find((link) => link.rel === ATOM_LINK_REL_ENCLOSURE);
  if (enclosureLink) {
    return { url: enclosureLink.href, type: enclosureLink.type };
  }

  return undefined;
}

function isPodcastEnclosure(enclosure: FeedEnclosure | undefined): boolean {
  const type = enclosure?.type;
  if (!type) {
    return false;
  }

  return PODCAST_ENCLOSURE_MIME_PREFIXES.some((prefix) => type.startsWith(prefix));
}

function isImageEnclosure(enclosure: FeedEnclosure | undefined): enclosure is FeedEnclosure {
  return enclosure?.type?.startsWith(IMAGE_ENCLOSURE_MIME_PREFIX) ?? false;
}

function parseItemGuid(data: Record<string, unknown>): FeedItemGuid | undefined {
  const guid = getElementAttribute(data, XmlTags.guid, "#text");
  if (!guid) {
    return undefined;
  }

  const isLink = getElementAttribute<boolean>(data, XmlTags.guid, `${ATTR_PREFIX}isPermaLink`) === false ? false : true;
  return {
    guid,
    isLink,
  };
}

function parseDuration(duration: string | number | undefined): number | undefined {
  if (!duration) {
    return undefined;
  }

  if (typeof duration === "number") {
    return duration;
  }

  // Parse duration in format HH:MM:SS or MM:SS or SS
  const parts = duration
    .toString()
    .split(":")
    .map((part) => parseInt(part, 10));

  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2]; // HH:MM:SS
  } else if (parts.length === 2) {
    return parts[0] * 60 + parts[1]; // MM:SS
  } else if (parts.length === 1) {
    return parts[0]; // SS
  }

  return undefined;
}

function parseDate(dateString: string | undefined): number {
  if (!dateString) {
    return 0;
  }

  const date = new Date(dateString);
  return isNaN(date.getTime()) ? 0 : date.getTime();
}

/**
 * Get namespaces map, key is the normalized XML namespace URI and value is the prefix used in the feed
 * @param data parsed XML feed response
 */
function getNamespacePrefixMap(data: Record<string, unknown>): Map<string, string> {
  const namespaces = new Map<string, string>();

  // Check all keys in the top-level object for namespace declarations
  for (const [key, value] of Object.entries(data)) {
    // Look for xmlns attributes (namespace declarations)
    if (key.startsWith(XMLNS_ATTR)) {
      const namespaceUri = value as string;
      // Use lowercase URI as the normalized key
      const normalizedKey = namespaceUri.toLowerCase();

      if (key === XMLNS_ATTR) {
        // Default namespace
        namespaces.set(normalizedKey, "default");
      } else if (key.startsWith(`${XMLNS_ATTR}:`)) {
        // Named namespace - extract the prefix
        const prefix = key.substring(`${XMLNS_ATTR}:`.length);
        namespaces.set(normalizedKey, prefix);
      }
    }
  }

  return namespaces;
}

function extractCategories(data: Record<string, unknown>, nsMap?: Map<string, string>): string[] {
  const categories: string[] = [];
  const category = data[XmlTags.category] || data[XmlTags.categories];
  if (category) {
    const regularCategories = Array.isArray(category) ? category : [category];
    regularCategories.forEach((cat) => {
      if (isString(cat)) {
        categories.push(cat);
        return;
      }

      if (isRecord(cat)) {
        const term = cat[`${ATTR_PREFIX}term`];
        if (isString(term)) {
          categories.push(term);
        }
      }
    });
  }

  const itunesCategory = getElement<unknown>(data, XmlTags.category, nsMap, XmlNamespaces.Itunes);
  if (itunesCategory) {
    const itunesCategories = Array.isArray(itunesCategory) ? itunesCategory : [itunesCategory];
    itunesCategories.forEach((cat) => collectItunesCategory(cat, nsMap, categories));
  }

  return [...new Set(categories)];
}

function collectItunesCategory(category: unknown, nsMap: Map<string, string> | undefined, collected: string[]): void {
  if (isString(category)) {
    collected.push(category);
    return;
  }

  if (!isRecord(category)) {
    return;
  }

  const text = category[`${ATTR_PREFIX}text`];
  if (isString(text)) {
    collected.push(text);
  }

  const nested = getElement<unknown>(category, XmlTags.category, nsMap, XmlNamespaces.Itunes);
  if (nested) {
    const nestedList = Array.isArray(nested) ? nested : [nested];
    nestedList.forEach((child) => collectItunesCategory(child, nsMap, collected));
  }
}

function getElement<T>(
  data: Record<string, unknown>,
  key: string,
  nsMap?: Map<string, string>,
  namespace?: string
): T | undefined {
  let prefix: string | undefined;
  if (nsMap && namespace) {
    prefix = nsMap.get(namespace);
    if (!prefix) {
      return undefined;
    }
  }

  const dataKey = prefix ? `${prefix}:${key}` : key;
  const value = data[dataKey] as T | undefined;
  return value;
}

function getStringElement(
  data: Record<string, unknown>,
  key: string,
  nsMap?: Map<string, string>,
  namespace?: string
): string | undefined {
  let prefix: string | undefined;
  if (nsMap && namespace) {
    prefix = nsMap.get(namespace);
    if (!prefix) {
      return undefined;
    }
  }

  const dataKey = prefix ? `${prefix}:${key}` : key;
  const value = data[dataKey];
  return isString(value) ? value : undefined;
}

function getElementWithDefault(
  data: Record<string, unknown>,
  key: string,
  defaultValue: string,
  nsMap?: Map<string, string>,
  namespace?: string
): string {
  const value = getElement<string>(data, key, nsMap, namespace);
  return value || defaultValue;
}

function getElementAttribute<T = string>(
  data: Record<string, unknown>,
  key: string,
  attr: string,
  nsMap?: Map<string, string>,
  namespace?: string
): T | undefined {
  let value = getElement<Record<string, unknown>>(data, key, nsMap, namespace);
  if (value) {
    if (isArray(value) && value.length > 0) {
      value = value[0] as Record<string, unknown>;
    }

    return value[attr] as T | undefined;
  }

  return undefined;
}
