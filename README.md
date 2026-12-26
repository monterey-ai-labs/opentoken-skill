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

## Use the skill

Read [the instructions](skills/opentoken/SKILL.md) and copy the whole `skills/opentoken` folder to **one** of these locations in a working directory you control.

| App | Project folder | Try this request |
| --- | --- | --- |
| [Codex](https://learn.chatgpt.com/docs/build-skills) | `.agents/skills/opentoken` | `$opentoken Design a copper-roofed clock tower and give me a preview.` |
| [Claude Code](https://code.claude.com/docs/en/skills) | `.claude/skills/opentoken` | `/opentoken Make an icy blue golf hole with bouncy walls.` |

Open that directory in your coding app. To contribute code, try “Add a keyboard shortcut to Tiny Golf for a practice shot. Show me the patch and test it before publishing anything.”

Using your coding app can consume your plan. You keep your login. Share only what you want public. Game pull requests may automatically publish after browser checks. Deleting the copied folder removes the skill.

Explore [the projects](https://opentoken2.vercel.app/projects) or [read their source](https://github.com/monterey-ai-labs).
