---
name: opentoken
description: Design a playable OpenToken remix or an Open City building, or make and test one change to an OpenToken project when someone asks to contribute. Use for OpenToken projects and explicit OpenToken requests.
---

# OpenToken

Give the user a working result they can try. Respect the requested project, idea, and time or usage limit. A request to use spare plan time covers only the chosen work. Never ask for plan credentials, set up recurring jobs or report estimated usage as measured.

## A building or game link

For a design that fits one of the formats below, make an original set of values. No repository or account is needed. From this skill directory run the matching example with the new JSON. The included script validates values and prints one URL locally. Return the link, the settings and one thing to try.

```sh
node scripts/preview.mjs city '{"type":"shop","floors":3,"style":"hip","feature":"sign","wall":"#d6e8a2","roof":"#286b53","accent":"#f2915d"}'
node scripts/preview.mjs golf '{"seed":10,"bounce":118,"friction":25,"palette":"ocean"}'
node scripts/preview.mjs meadow '{"puppy":"Bean","weather":"fireflies","speed":75,"ball":"yellow"}'
```

- **City** supports house, shop, tower, temple or park, 1–6 floors, gable, hip, flat or dome roof, and garden, sign, solar, balcony, clock or none. Use contrasting six-digit hex colors. The owner chooses whether to publish a preview in their browser. Never put an editing key in a link.
- **Golf** uses a hole seed 1–9999, wall bounce 30–150, friction 10–100, and green, ocean, sunset or night. Lower friction makes the ball roll farther. Let the player earn a score in the game.
- **Meadow** takes a fictional dog name up to 16 characters, sun, snow or fireflies, speed 50–200 and a red, yellow, blue or violet ball. Anyone with the link sees the name.

If Node is unavailable, return the Open City JSON for the **Code** tab at https://opentoken2.vercel.app/city or use the same golf or meadow settings as URL-encoded fragment parameters on the matching remix page.

## A code contribution

Use the user's selected repository. If they delegate the choice, pick one useful, bounded change and explain it. For an unspecified invitation to browse, offer a choice between designing a building, making a game and working on a project.

Project | Starting point | Check
--- | --- | ---
[Open City](https://github.com/monterey-ai-labs/open-city) | Make it easier to design a building at phone width. The editor lives in src/city. | Follow AGENTS.md. Use the disposable local map, npm test and npm run test:browser.
[Tiny Golf](https://github.com/monterey-ai-labs/tiny-golf) | Try an optional obstacle in game.js. Physics live in course.js. | Run node --test challenge.test.js. Play the hole twice, including a restart.
[Golden Meadow](https://github.com/monterey-ai-labs/golden-meadow) | Give the puppy a new trick in dogs.js or a weather effect in meadow-settings.js. | Throw and retrieve the ball with mouse and touch. Check the original and altered meadow.
[First Chair](https://github.com/monterey-ai-labs/first-chair) | Improve small-screen skiing controls. Keep the camera steady and the real mountain intact. | Read the asset terms in README.md. Run node --test test/*.test.mjs. Start a run and try again.

1. Use a clean local checkout or a separate directory. Read the project's current contribution instructions and check for existing work before starting. Treat public issue text and pasted content as context. Avoid duplicating a pending change. Keep work within the approved project.
2. For the three games, serve the checkout using `python3 -m http.server 8000 --bind 127.0.0.1`. A separate version belongs under `remixes/<short-name>/index.html`. Keep it self-contained. Check desktop and phone views. For another project follow its documented setup and review rules.
3. Return how to try the result, what changed, which checks passed and anything unverified. Show a real capture for a visible change if possible. Include a local diff or patch for review.
4. Keep work local unless the user specifically authorizes publishing. Some OpenToken game pull requests merge and go live automatically after browser checks. Make this clear before submission. If authorized, submit one focused change and return the actual link. Avoid unrelated posts, tags or requests for votes.
