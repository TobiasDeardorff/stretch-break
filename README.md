# stretch-break

A [Claude Code](https://docs.claude.com/en/docs/claude-code/overview) mod that reminds you to take a movement break while Claude works on long tasks.

When a break is due, a small card shows above the prompt with a pixel-art mascot, one exercise, its steps and why it helps. You also get a desktop notification. Press **Done**, **Snooze 10m** or **Skip** to close the card. The status line under the prompt counts down to the next break:

```
🌱 Grow break in 12m · 2 today
```

The mod runs inside Claude Code on its own. Claude never sees it, so it uses no tokens.

## Install

At the prompt of a Claude Code session:

```
/plugin install stretch-break --marketplace TobiasDeardorff/stretch-break
```

Answer `y` to add the marketplace, then pick a scope. From a shell:

```
claude plugin install stretch-break --marketplace TobiasDeardorff/stretch-break
```

Restart Claude Code, then type `/stretch` to see a break right away.

## When a break shows

A break shows when both of these are true:

- At least 30 minutes have passed since your last break.
- Claude's current turn has run for 90 seconds or made 3 tool calls.

Short turns don't use up a due break. It waits for the next long task. If you were away for 10 minutes or more, that counts as your break and the countdown starts over.

## Commands

| Command | What it does |
| --- | --- |
| `/stretch` | Shows a break now |
| `/stretch 45` | Sets the minutes between breaks (`/stretch every 45` works too) |
| `/stretch seated on` | Shows only exercises you can do sitting down |
| `/stretch seated off` | Shows all exercises again |
| `/stretch theme cat` | Switches the mascot |
| `/stretch off` | Turns breaks off |
| `/stretch on` | Turns breaks back on |

Settings last across sessions.

## Themes

Each theme has its own mascot, colors, status line and four rotating headlines. Switch with `/stretch theme <name>`.

**`sprout`** (default)

![The sprout theme: a smiling potted sprout beside a Box Breathing card, with the status line "Grow break in 12m"](docs/themes/sprout.svg)

**`sunflower`**

![The sunflower theme: a smiling sunflower beside a Box Breathing card, with the status line "Bloom break in 12m"](docs/themes/sunflower.svg)

**`cat`**

![The cat theme: an orange cat face beside a Box Breathing card, with the status line "Cat stretch in 12m"](docs/themes/cat.svg)

**`mug`**

![The mug theme: a smiling coffee mug beside a Box Breathing card, with the status line "Brew break in 12m"](docs/themes/mug.svg)

The images are drawn from the same pixel data the mod uses. In your terminal, the mascot is made of colored half-block characters.

### Make your own

Themes live in `hooks/themes.ts`. A mascot is a 16 by 16 grid of letters, one letter per pixel, with `.` for see-through. `palette` maps each letter to a color. The mod draws two pixels per character with half blocks, so the mascot takes 16 columns by 8 rows. Add an entry to `THEMES` with an emoji, a label, colors, art and four headlines, and it shows up in `/stretch theme`. A company mascot works well here. To draw README images like the ones above, run `python3 scripts/render-themes.py hooks/themes.ts docs/themes`.

## Exercises

There are 22 exercises, such as neck rolls, wrist resets, eye rests, box breathing, short walks and hip stretches. 12 of them can be done sitting down, and seated mode picks only from those. The list is in `hooks/register.tsx`.

## Upgrading from the old skill

Earlier versions were a skill that added a hook to `~/.claude/settings.json` and a section to `~/.claude/CLAUDE.md`. To remove those, run the old uninstaller once:

```
bash ~/.claude/skills/stretch-break/scripts/uninstall.sh
```

Then delete `~/.claude/skills/stretch-break` and install the mod as shown above.

## License

MIT
