import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { codeReview } from "../skills/opentoken/scripts/code.mjs";
import { codeReviewAt, codeReviewId } from "../skills/opentoken/scripts/code-links.mjs";

const site = "https://opentoken2.vercel.app/code";
const commit = "1298df1a".repeat(5);
const blob = "https://github.com/team/project/blob/" + commit + "/index.js";
const first = blob + "#L1-L10";
const second = blob + "#L24-L42";
const raw =
  "https://raw.githubusercontent.com/team/project/" +
  commit +
  "/index.js#L1-L10";

function run(args) {
  return spawnSync(
    process.execPath,
    [
      "--import",
      "data:text/javascript,globalThis.fetch=()=>process.exit(73)",
      fileURLToPath(new URL("../skills/opentoken/scripts/code.mjs", import.meta.url)),
      ...args,
    ],
    { env: {}, timeout: 5000, encoding: "utf8" },
  );
}

function read(url) {
  assert.ok(url.startsWith(site + "#v1."));
  const result = codeReviewAt(url.slice(site.length));
  assert.ok(result);
  assert.match(result.nonce, /^[0-9a-f]{32}$/);
  return result;
}

test("Markdown and plain links parse in the browser and create different polls offline", async () => {
  const result = run([raw, second]);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, "");
  const [, url] =
    /^\[Compare both code excerpts on OpenToken\]\((\S+)\)\n$/.exec(
      result.stdout,
    );
  const spec = read(url);
  assert.deepEqual(spec, {
    files: [first, second],
    question: "ship",
    tokens: null,
    nonce: spec.nonce,
  });
  const other = codeReview(["--url", first, second]);
  assert.notEqual(read(other).nonce, spec.nonce);
  assert.notEqual(
    await codeReviewId(url.slice(site.length)),
    await codeReviewId(other.slice(site.length)),
  );
});

test("Options preserve file order, question and exact counts", () => {
  for (const question of ["clear", "ship", "test"]) {
    const result = run([
      second,
      "--question",
      question,
      "--tokens",
      "1",
      "10000000000",
      raw,
      "--url",
    ]);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /^\S+\n$/);
    const spec = read(result.stdout.trim());
    assert.deepEqual(spec, {
      files: [second, first],
      question,
      tokens: [1, 10000000000],
      nonce: spec.nonce,
    });
  }
});

test("Invalid or repeated arguments and unsafe links yield no poll", () => {
  for (const args of [
    [],
    [first],
    [raw, first],
    [first, second, blob],
    [first.replace(commit, "main"), second],
    ["./index.js", second],
    [first + "?key=PRIVATE", second],
    [first, "PRIVATE"],
    [first, second, "--url", "--url"],
    [first, second, "--question"],
    [first, second, "--question", "custom"],
    [first, second, "--question", "ship", "--question", "ship"],
    [first, second, "--tokens", "10"],
    [first, second, "--tokens", "1", "2", "--tokens", "2", "1"],
    [first, second, "--help"],
    [first, second, "--vote"],
    [first, second, "--url=true"],
    ...["", "0", "03", "-1", "2.5", "1e3", "10000000001"].map((n) => [
      first,
      second,
      "--tokens",
      n,
      "2",
    ]),
  ])
    assert.throws(() => codeReview(args));
});

test("Help is explicit and command errors never repeat user input", () => {
  const help = run(["--help"]);
  assert.equal(help.status, 0);
  assert.match(help.stdout, /commit SHA/);
  for (const args of [
    [first, second, "--PRIVATE"],
    [first, second + "?token=PRIVATE"],
  ]) {
    const result = run(args);
    assert.equal(result.status, 1);
    assert.equal(result.stdout, "");
    assert.doesNotMatch(result.stderr, /PRIVATE|https:|Error:/);
  }
});
