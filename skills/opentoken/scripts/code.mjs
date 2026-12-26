import { randomBytes } from "node:crypto";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { codeAt, makeCodeReview } from "./code-links.mjs";

const help = `node code.mjs <first GitHub permalink> <second GitHub permalink>
  --url                        Print only the URL
  --question ship|clear|test   Choose the review question (default ship)
  --tokens 18554 105743        Include two run totals in file order

Use public files pinned to a full commit SHA. To select lines, add #L8-L22.
The command makes a new poll link offline. Keep the link for every reviewer.
Anyone with the link can read the file URLs and optional totals.`;

class Problem extends Error {}

export function codeReview(args) {
  if (args.length === 1 && args[0] === "--help") return help;
  const files = [];
  let question,
    tokens = null,
    urlOnly = false;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--url" && !urlOnly) {
      urlOnly = true;
    } else if (arg === "--question" && !question) {
      question = args[++i];
      if (!["ship", "clear", "test"].includes(question))
        throw new Problem("Choose --question ship, clear or test.");
    } else if (arg === "--tokens" && !tokens) {
      const values = [args[++i], args[++i]];
      if (
        !values.every(
          (v) =>
            typeof v === "string" &&
            /^[1-9]\d{0,10}$/.test(v) &&
            Number(v) <= 1e10,
        )
      )
        throw new Problem(
          "Use --tokens with two whole numbers from 1 to 10000000000.",
        );
      tokens = values.map(Number);
    } else if (arg.startsWith("-")) {
      throw new Problem(
        "Unknown or repeated option. Run node code.mjs --help.",
      );
    } else {
      files.push(codeAt(arg)?.url);
    }
  }
  if (files.length !== 2 || !files[0] || !files[1] || files[0] === files[1])
    throw new Problem(
      "Use two different public GitHub permalinks pinned to full commit SHAs. Run node code.mjs --help.",
    );
  const hash = makeCodeReview({
    files,
    question: question ?? "ship",
    tokens,
    nonce: randomBytes(16).toString("hex"),
  });
  if (!hash)
    throw new Problem(
      "Could not make this link. Try shorter public GitHub permalinks.",
    );
  const url = "https://opentoken2.vercel.app/code" + hash;
  return urlOnly
    ? url
    : "[Compare both code excerpts on OpenToken](" + url + ")";
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  try {
    console.log(codeReview(process.argv.slice(2)));
  } catch (error) {
    console.error(
      error instanceof Problem
        ? error.message
        : "Could not make a code review link.",
    );
    process.exitCode = 1;
  }
}
