<p align="center"><img src="assets/banner.svg" alt="itqan-design - إتقان التصميم" width="100%"></p>

<p align="center"><a href="README.md">العربية</a> · <b>English</b></p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-e3b45c" alt="MIT license"></a>
  <img src="https://img.shields.io/badge/ChatGPT_Codex-0f2a26" alt="ChatGPT Codex">
  <img src="https://img.shields.io/badge/Antigravity-0f2a26" alt="Google Antigravity">
  <img src="https://img.shields.io/badge/Node-22%2B-0f2a26" alt="Node 22+">
</p>

A skill for coding agents that designs websites and apps. It asks you first and suggests ideas, then works through 14 design tools step by step and proves what each one left in the code. *Itqan* (إتقان) is Arabic for doing something with mastery and care.

<p align="center"><img src="assets/example.jpg" alt="The boarding section of a demo stable site: an Arabian horse behind the stretched Arabic word for boarding" width="100%"></p>

A section of a demo site for a stable, built with an earlier version of the skill. The stable is fictional and the photo is free to use.

## Install

You need Node 22 or later, Git, and Chrome, Edge or Chromium. On macOS or Linux:

```sh
git clone https://github.com/3bdALR7mann/itqan-design.git
cd itqan-design
./install.sh
```

This installs the skill in `~/.agents/skills`, the folder Codex and Antigravity read, and then downloads the tools' guides. Open a new session after installing.

<details>
<summary>Other ways to install</summary>

<br>

**An agent with its own folder:** add the folder to the command, and it is linked to the same copy:

```sh
./install.sh ~/path/to/agent/skills
```

**Without cloning:**

```sh
npx skills add 3bdALR7mann/itqan-design
```

With this method the tools' guides are downloaded on first use.

</details>

## Use

Call the skill by name with your request:

| Tool | Command |
|---|---|
| Codex | `$itqan-design` |
| Antigravity | `/itqan-design` |

Examples:

- "A website for a flower shop in Salmiya called Ward Nada"
- "Improve the bookings dashboard and keep its identity"
- "Show me 3 directions for an app that splits the bill between friends"

Small edits, such as a color or a line of text, are done directly without the stages.

## How it works

### It asks first

There are two rounds, and no design work starts before your answers:

1. **What do you want?** Any design you have in mind, the feeling, how much motion, where images come from, who uses it, and what you never want to see.
2. **Suggestions for your project:** three big ideas, plus a numbered list of motion ideas to pick from.

Every idea you pick is required, and dropping one needs your approval.

### Then it works step by step

It only moves on once the tools of the current step are proven:

| Step | What happens | Tools |
|---|---|---|
| **1. Direction** | Colors, type, and the page's story in scenes | Taste Skill |
| **2. Foundation** | A complete static page with real content | UI Skills, shadcn/ui, Lucide |
| **3. Signature components** | Details that serve the ideas you picked | Cult UI, React Bits, Galaxy, Embla |
| **4. Motion** | Transitions and scroll scenes | Motion Design, Motion, GSAP |
| **5. Polish** | Every button and form is tried | Make Interfaces Feel Better |
| **6. Review** | Every section is photographed and its weakest part fixed | Impeccable, unslop-anything |

### Then it proves the result

The checker reads the code the page really loads, then opens the page at three sizes. A component that is installed but never used does not count. This is its answer to a still page whose owner asked for strong motion (translated from Arabic):

```text
✗ page
  [still] The user chose strong motion, and the first screen is completely still after loading. Add something from their idea that moves on its own

✗ Not complete: 14 of 14 tools proven. The design is not ready, so do not deliver it.
```

It also catches Arabic text in a font without Arabic letters, button labels broken over two lines, links that go nowhere, small touch targets and weak contrast.

## Generated images

If the agent has an image tool, it uses that. Otherwise it uses Nano Banana with your own Gemini key in `GEMINI_API_KEY`, which costs about 5 cents per image. It can also split an image into layers that move at different speeds. This part is experimental.

## Limits

- **The checker measures the minimum.** It proves that the tools were used and the page is sound. Whether it is beautiful is for your eyes to judge.
- **Some agents stop early.** If the last reply does not start with "✓ ناجح" (passed), tell it to continue.
- **Mobile apps** (Expo and Swift) use only the tools that work there, and only their code is checked.
- **A full run is long** and uses more of your agent's allowance than a normal request.
- **Publishing needs your permission.** The skill never uploads or publishes anything by itself.

## Files

| File | Contents |
|---|---|
| [SKILL.md](skills/itqan-design/SKILL.md) | Rules, questions and stages |
| [steps.md](skills/itqan-design/references/steps.md) | The six steps |
| [ideas.md](skills/itqan-design/references/ideas.md) | The idea bank |
| [direction.md](skills/itqan-design/references/direction.md) | Choosing the direction and images |
| [tools.md](skills/itqan-design/references/tools.md) | Each tool's role, and what to do when they disagree |
| [arabic.md](skills/itqan-design/references/arabic.md) | Type and motion rules for Arabic |
| [scripts](skills/itqan-design/scripts) | The steps, the checker and image generation |

The instructions are written in Arabic, and the skill replies in the user's language.

## Tools and their licenses

This repository does not contain the tools' files. They are downloaded from their sources to your machine, each under its owners' license:

| Tool | License |
|---|---|
| [Impeccable](https://github.com/pbakaus/impeccable) | Apache-2.0 |
| [Taste Skill](https://github.com/Leonxlnx/taste-skill) | MIT |
| [unslop-anything](https://github.com/erkamyaman/unslop-anything) | MIT |
| [UI Skills](https://github.com/ibelick/ui-skills) | MIT |
| [Make Interfaces Feel Better](https://github.com/jakubkrehel/make-interfaces-feel-better) | MIT |
| [Motion Design](https://github.com/LottieFiles/motion-design-skill) | MIT |
| [shadcn/ui](https://github.com/shadcn-ui/ui) | MIT |
| [Lucide](https://github.com/lucide-icons/lucide) | ISC |
| [Cult UI](https://github.com/nolly-studio/cult-ui) | MIT |
| [React Bits](https://github.com/DavidHDev/react-bits) | MIT + Commons Clause |
| [Galaxy](https://github.com/uiverse-io/galaxy) | MIT |
| [Embla Carousel](https://github.com/davidjerleke/embla-carousel) | MIT |
| [Motion](https://github.com/motiondivision/motion) | MIT |
| [GSAP](https://github.com/greensock/GSAP) | [GSAP standard "no charge" license](https://gsap.com/standard-license) |

## License

[MIT](LICENSE).
