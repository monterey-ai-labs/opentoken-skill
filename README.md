# OpenToken

Make something you can play in a browser. Give your coding app an idea and get a link back. For a bigger change, work on a public project and test it locally before sharing it.

[Design a building](https://opentoken2.vercel.app/city) · [Make a golf hole](https://opentoken2.vercel.app/remix/tiny-golf) · [Play fetch](https://opentoken2.vercel.app/remix/golden-meadow) · [Ski a mountain](https://opentoken2.vercel.app/ski)

## Try it without installing

[Open this clock tower](https://opentoken2.vercel.app/city#design=tower.5.dome.clock.fce4bb.226e78.e35a28) and change a color. Choose whether to build it on the map. A published location has an address you can send to someone so they can build next door.

With Node.js 22 or later, run this in a checkout to make the same link locally.

```sh
node skills/opentoken/scripts/preview.mjs city '{"type":"tower","floors":5,"style":"dome","feature":"clock","wall":"#fce4bb","roof":"#226e78","accent":"#e35a28"}'
```

The [script](skills/opentoken/scripts/preview.mjs) has no dependencies, network calls, analytics or login. Run `node --test` to try the tests.

## Ask for feedback from your editor

Try “Use OpenToken to compare these two public GitHub screenshots. Ask which one is easier to read and give me the link.” Or give it a public pull request with two screenshots in its description. Send the resulting link to your reviewers. Reuse the same link to keep votes together. Everyone with the link can see the source URLs and the weekly totals.

[Try the review in your browser](https://opentoken2.vercel.app/review) or run this example from the repository root. It prints a fresh link for the two public world clocks. It works offline.

```sh
screens=https://raw.githubusercontent.com/monterey-ai-labs/opentoken-compare/86a3e7c36e6fa14115ec59037602c58dbc963963/screens
node skills/opentoken/scripts/review.mjs "$screens/time-one.png" "$screens/time-edit.png" --question read --tokens 18554 105743 --url
```

The [review command](skills/opentoken/scripts/review.mjs) and [link format](skills/opentoken/scripts/review-links.mjs) come from [OpenToken Compare](https://github.com/monterey-ai-labs/opentoken-compare/tree/f70be757525f82c9e6f179358395ca71f29b73a9) with a local module path and a pointer to the offline tool for private files. A public pull request URL in place of the pair makes one anonymous read from GitHub. The command never uploads a screenshot, votes or comments. Keep private files in an [offline comparison](https://opentoken2.vercel.app/pair).

## Compare two versions of a function

[Compare a pull request](https://opentoken2.vercel.app/code#pr) or [try the Tiny Golf change](https://opentoken2.vercel.app/code#pr=monterey-ai-labs/tiny-golf/3). Select **Find changes**, choose a section with added and removed lines and select **Make voting link**. You get a blind comparison pinned to the original and proposed commits. Share the same link with everyone voting.

Try “Use OpenToken to ask which of these two public GitHub snippets is easier to follow. Give me the link.” In a browser, [try the sorting example](https://opentoken2.vercel.app/code#sort) or [choose two files](https://opentoken2.vercel.app/code#new).

```sh
runs=https://github.com/monterey-ai-labs/opentoken-compare/blob/6d4b7df66819dcade4677854b4633b7283105a4b/runs
node skills/opentoken/scripts/code.mjs "$runs/sort-one.html#L223-L246" "$runs/sort-edit.html#L105-L123" --question clear --url
```

This [command](skills/opentoken/scripts/code.mjs) works offline. It includes the public GitHub URLs and selected lines in the link. Opening it loads the files as text directly from GitHub. To collect votes in one place, send everyone the same link. For a workflow summary, see [OpenToken Compare](https://github.com/monterey-ai-labs/opentoken-compare#compare-two-code-snippets).

## Invite someone to help

Give the skill a public GitHub issue and ask for a test link. A contributor can open the task in their own coding app and review a local change. To invite broader contributions, use the repository URL. This example prints a link and leaves the repository alone.

```sh
node skills/opentoken/scripts/invite.mjs https://github.com/monterey-ai-labs/opentoken-compare
```

Append `--test` to an issue URL or `--badge` to a repository URL. The badge command prints Markdown. Publishing the badge in a public README lets the project join OpenToken when someone clicks it. This [formatter](skills/opentoken/scripts/invite.mjs) runs locally and cannot check that a project or issue is public. Check the destination before sharing.

## Use the skill

Read [the instructions](skills/opentoken/SKILL.md) and copy the whole `skills/opentoken` folder to **one** of these locations in a working directory you control.

| App | Project folder | Try this request |
| --- | --- | --- |
| [Codex](https://learn.chatgpt.com/docs/build-skills) | `.agents/skills/opentoken` | `$opentoken Design a copper-roofed clock tower and give me a preview.` |
| [Claude Code](https://code.claude.com/docs/en/skills) | `.claude/skills/opentoken` | `/opentoken Make an icy blue golf hole with bouncy walls.` |

Open that directory in your coding app. To contribute code, try “Add a keyboard shortcut to Tiny Golf for a practice shot. Show me the patch and test it before publishing anything.”

Using your coding app can consume your plan. You keep your login. Share only what you want public. Game pull requests may automatically publish after browser checks. Deleting the copied folder removes the skill.

Explore [the projects](https://opentoken2.vercel.app/projects) or [read their source](https://github.com/monterey-ai-labs).
