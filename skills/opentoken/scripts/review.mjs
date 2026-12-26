import { randomBytes } from "node:crypto";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { imageAt, imagesFrom, makeReview, pullAt } from "./review-links.mjs";

const site = "https://opentoken2.vercel.app/review";
const help = `node review.mjs <public GitHub pull request URL>
node review.mjs <first GitHub image URL> <second GitHub image URL>
  --url                        Print only the URL instead of Markdown
  --question ship|clear|read   Ask what to ship, which is clearer, or which is easier to read
  --tokens 18554 105743        Supply the two token counts in image order

A pull request needs exactly two different screenshot links in its description.
Use two public image URLs to work offline. Nothing is posted or voted on.`;

class Problem extends Error {}
const select =
  "Use two different public GitHub images or select a pair at " +
  site +
  ". For local or private files, use the offline tool at https://opentoken2.vercel.app/pair";

function parse(args) {
  const urls = [];
  let tokens = null,
    question,
    urlOnly = false;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--url" && !urlOnly) {
      urlOnly = true;
    } else if (arg === "--question" && !question) {
      question = args[++i];
      if (!["ship", "clear", "read"].includes(question))
        throw new Problem("Choose --question ship, clear or read.");
    } else if (arg === "--tokens" && !tokens) {
      const values = [args[++i], args[++i]];
      if (!values.every((v) => /^[1-9]\d{0,10}$/.test(v) && Number(v) <= 1e10))
        throw new Problem(
          "Use --tokens with two whole numbers from 1 to 10000000000.",
        );
      tokens = values.map(Number);
    } else if (arg.startsWith("-")) {
      throw new Problem(
        "Unknown or repeated option. Run node review.mjs --help.",
      );
    } else {
      urls.push(arg);
    }
  }
  if (urls.length !== 1 && urls.length !== 2) throw new Problem(help);
  return { urls, tokens, question: question ?? "ship", urlOnly };
}

async function fromPull(pr, request) {
  // One anonymous GET. Don't follow a redirect, consult git credentials,
  // download screenshots or scan titles, comments and other metadata.
  let data;
  try {
    const response = await request(pr.api, {
      method: "GET",
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "OpenToken-Compare",
      },
      credentials: "omit",
      redirect: "error",
      referrerPolicy: "no-referrer",
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (response.status === 403 || response.status === 429)
      throw new Problem(
        "GitHub limited anonymous requests. Try two public image URLs instead.",
      );
    if (!response.ok || response.redirected) throw new Error();
    const chunks = [];
    let size = 0;
    for await (const bytes of response.body) {
      size += bytes.byteLength;
      if (size > 1024 * 1024) throw new Problem(select);
      chunks.push(bytes);
    }
    data = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch (error) {
    if (error instanceof Problem) throw error;
    throw new Problem(
      "Could not read the public GitHub pull request. Try two public image URLs instead.",
    );
  }
  if (
    data?.base?.repo?.private !== false ||
    data.number !== pr.number ||
    typeof data.html_url !== "string" ||
    data.html_url.toLowerCase() !== pr.url.toLowerCase()
  )
    throw new Problem("Use the canonical URL of a public GitHub pull request.");
  // Never choose the first pair from a longer, partially read description.
  if (typeof data.body !== "string" || Buffer.byteLength(data.body) > 65536)
    throw new Problem(select);
  return imagesFrom(data.body);
}

export async function review(args, request = globalThis.fetch) {
  if (args.length === 1 && args[0] === "--help") return help;
  const { urls, question, tokens, urlOnly } = parse(args);
  const pr = urls.length === 1 ? pullAt(urls[0]) : null;
  if (urls.length === 1 && !pr)
    throw new Problem(
      "Use a public GitHub pull request URL or two image URLs. For local files, use https://opentoken2.vercel.app/pair",
    );
  const images = pr ? await fromPull(pr, request) : urls.map(imageAt);
  if (
    images.length !== 2 ||
    !images[0] ||
    !images[1] ||
    images[0] === images[1]
  )
    throw new Problem(select);
  const hash = makeReview({
    images,
    pull: pr?.url ?? null,
    question,
    tokens,
    nonce: randomBytes(16).toString("hex"),
  });
  if (!hash)
    throw new Problem("The link is too long. Try shorter public image URLs.");
  const url = site + hash;
  return urlOnly ? url : "[Vote on both screenshots in OpenToken](" + url + ")";
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  try {
    console.log(await review(process.argv.slice(2)));
  } catch (error) {
    console.error(
      error instanceof Problem
        ? error.message
        : "Could not make a review link.",
    );
    process.exitCode = 1;
  }
}
