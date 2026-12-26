import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { review } from "../skills/opentoken/scripts/review.mjs";
import { reviewAt } from "../skills/opentoken/scripts/review-links.mjs";

const site = "https://opentoken2.vercel.app/review";
const pull = "https://github.com/Org/Example/pull/42";
const before = "https://raw.githubusercontent.com/org/example/main/before.png";
const after =
  "https://github.com/user-attachments/assets/92441e35-39f4-47f0-b284-4fd1d854897b";
const other = "https://user-images.githubusercontent.com/8765/updated.jpg";
const body = "![first](" + before + ')\n<img src="' + after + '">';
const pr = {
  number: 42,
  html_url: pull,
  base: { repo: { private: false } },
  body,
  title: other,
};
const reply = (data) => async () => Response.json(data);

function read(url) {
  assert.ok(url.startsWith(site + "#v1."));
  const spec = reviewAt(url.slice(site.length));
  assert.ok(spec);
  assert.match(spec.nonce, /^[a-f0-9]{32}$/);
  return spec;
}

// The child process never has a live fetch, including in failure cases.
function run(args, stub = "async () => { throw Error('Unexpected fetch') }") {
  const setup =
    "data:text/javascript," + encodeURIComponent("globalThis.fetch = " + stub);
  return spawnSync(
    process.execPath,
    [
      "--import",
      setup,
      fileURLToPath(new URL("../skills/opentoken/scripts/review.mjs", import.meta.url)),
      ...args,
    ],
    {
      encoding: "utf8",
      env: {},
      timeout: 5000,
    },
  );
}

test("Two URLs need no network or credentials and produce one Markdown link", async () => {
  const md = run([before, after]);
  assert.equal(md.status, 0, md.stderr);
  assert.equal(md.stderr, "");
  const [, url] = /^\[Vote on both screenshots in OpenToken\]\((\S+)\)\n$/.exec(
    md.stdout,
  );
  const first = read(url);
  assert.deepEqual(first, {
    images: [before, after],
    pull: null,
    question: "ship",
    tokens: null,
    nonce: first.nonce,
  });
  let calls = 0;
  const second = read(
    await review(["--url", before, after], async () => {
      calls++;
    }),
  );
  assert.equal(calls, 0);
  assert.notEqual(first.nonce, second.nonce);
});

test("Only the canonical public GitHub API URL receives one anonymous GET", async () => {
  let calls = 0;
  const url = await review(
    [
      pull + "/",
      "--url",
      "--question",
      "clear",
      "--tokens",
      "1",
      "10000000000",
    ],
    async (url, options) => {
      calls++;
      assert.equal(url, "https://api.github.com/repos/Org/Example/pulls/42");
      assert.equal(options.method, "GET");
      assert.equal(options.body, undefined);
      assert.equal(options.credentials, "omit");
      assert.equal(options.redirect, "error");
      assert.equal(options.referrerPolicy, "no-referrer");
      assert.equal(options.cache, "no-store");
      assert.ok(
        options.signal instanceof AbortSignal && !options.signal.aborted,
      );
      assert.deepEqual(Object.keys(options.headers).sort(), [
        "Accept",
        "User-Agent",
      ]);
      return Response.json({ ...pr, html_url: pull.toLowerCase() });
    },
  );
  assert.equal(calls, 1);
  const result = read(url);
  assert.deepEqual(result, {
    images: [before, after],
    pull,
    question: "clear",
    tokens: [1, 1e10],
    nonce: result.nonce,
  });
});

test("The script supports a PR and optional token counts in screenshot order", () => {
  const result = run(
    [pull, "--tokens", "18554", "105743", "--question", "read", "--url"],
    "async () => Response.json(" + JSON.stringify(pr) + ")",
  );
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /^\S+\n$/);
  const spec = read(result.stdout.trim());
  assert.equal(spec.question, "read");
  assert.deepEqual(spec.tokens, [18554, 105743]);
  assert.equal(spec.pull, pull);
});

test("Other PR fields do not supply images or override public identity", async () => {
  for (const override of [
    { number: 43 },
    { html_url: pull + "1" },
    { base: null },
    { base: { repo: { private: true } } },
    { base: { repo: {} } },
  ])
    await assert.rejects(
      review([pull], reply({ ...pr, ...override })),
      /public GitHub pull request/,
    );
  for (const description of [
    null,
    "",
    before,
    before + " " + before,
    body + " " + other,
    body + " ".repeat(65536) + other,
  ])
    await assert.rejects(
      review([pull], reply({ ...pr, body: description })),
      /select a pair at https:\/\/opentoken2\.vercel\.app\/review/,
    );
});

test("Bad input never sends a request and cannot leak pasted text to stderr", async () => {
  let calls = 0;
  for (const args of [
    [],
    [pull + "?secret=test"],
    ["https://user:secret@github.com/owner/repo/pull/42"],
    [before, before],
    [pull, after],
    [before, after, other],
    [pull, "--unknown"],
    [pull, "--url", "--url"],
    [pull, "--question", "ship", "--question", "clear"],
    [pull, "--question", "readable"],
    [pull, "--tokens", "1"],
    [pull, "--tokens", "2", "1.5"],
    [pull, "--tokens", "0", "2"],
    [pull, "--tokens", "123", "10000000001"],
    [pull, "--tokens", "1e4", "20"],
  ])
    await assert.rejects(
      review(args, async () => {
        calls++;
      }),
    );
  assert.equal(calls, 0);
  const failure = run([before + "?signed=SECRET", after]);
  assert.equal(failure.status, 1);
  assert.equal(failure.stdout, "");
  assert.doesNotMatch(failure.stderr, /SECRET|signed|before\.png/);
});

test("GitHub limits, malformed responses and transport errors fail safely", async () => {
  for (const status of [403, 429])
    await assert.rejects(
      review([pull], async () => new Response(null, { status })),
      /limited/,
    );
  for (const stub of [
    async () => new Response(null, { status: 302 }),
    async () => new Response("SECRET", { status: 404 }),
    async () => new Response("SECRET"),
    async () => {
      throw new Error("SECRET");
    },
    reply({ ...pr, padding: "x".repeat(1024 * 1024) }),
  ])
    await assert.rejects(
      review([pull], stub),
      (e) => !e.message.includes("SECRET") && /image/i.test(e.message),
    );
});

test("Private screenshots stay local with an offline alternative", async () => {
  let requested = false
  await assert.rejects(
    review(["./before.png", "./after.png"], () => { requested = true }),
    (error) => error.message.includes("https://opentoken2.vercel.app/pair") && !error.message.includes("before.png")
  )
  assert.equal(requested, false)
})
