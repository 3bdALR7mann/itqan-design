<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/name-dark.png">
    <img src="assets/name-light.png" alt="itqan-design" width="560">
  </picture>
</p>

<p align="center">A skill that makes your coding agent work like a designer: it asks, suggests, then builds with 14 tools and proves the result.</p>

<p align="center">Claude Code &nbsp;·&nbsp; Codex &nbsp;·&nbsp; Antigravity &nbsp;·&nbsp; Hermes Agent</p>

<p align="center"><a href="README.md">العربية</a> &nbsp;|&nbsp; <b>English</b></p>

<br>

<img src="assets/stable.jpg" alt="Al Mada stable website: an Arabian horse standing on a stretched letter of the stable's name" width="100%">

<p align="center"><sub>A demo site for a stable: its name became the ground the horse stands on.</sub></p>

## Install

```sh
git clone https://github.com/3bdALR7mann/itqan-design.git
cd itqan-design
./install.sh
```

It installs for every supported agent it finds on your machine. Open a new session, then call it with your request:

| Agent | Command | Install for it alone |
|---|---|---|
| **Claude Code** | `/itqan-design` | `./install.sh claude` |
| **Codex** | `$itqan-design` | `./install.sh codex` |
| **Antigravity** | `/itqan-design` | `./install.sh antigravity` |
| **Hermes Agent** | `/itqan-design` | `./install.sh hermes` |

You need macOS or Linux, Node 22 or later, and Chrome, Edge or Chromium. For another agent, pass the path of its skills folder.

## How it works

> **You:** I want a website for a flower shop in Salmiya called Ward Nada

1. **It asks.** What visitors should feel, how much motion, where images come from, and what you never want to see.
2. **It suggests.** Three big ideas for your project, plus a numbered list of motion ideas to pick from.
3. **It builds step by step.** Direction, foundation, components, motion, polish, review.
4. **It proves the result.** A checker opens the page at phone, tablet and desktop sizes, and rejects it if an idea you picked is missing or a tool was never used.

*Itqan* (إتقان) is Arabic for doing something with mastery and care. The instructions are written in Arabic, and the skill replies in your language.

## Before and after

A bookings dashboard for a car wash. The request: let staff move the queue quickly and see who is late.

| Before | After |
|---|---|
| <img src="assets/dashboard-before.jpg" alt="Before: a purple header and a plain table"> | <img src="assets/dashboard-after.jpg" alt="After: late cars at the top and the queue split into stages"> |

## From a blank page

A flower shop that should feel like a printed catalog: white paper, one large photo, few words.

<img src="assets/flowers.jpg" alt="Ward Nada website: a large bouquet of white roses beside the shop's name" width="100%">

<sub>All three are demo projects built with earlier versions of the skill. The photos are free to use.</sub>

## Before you start

- **The checker measures the minimum.** It proves the page is sound and the tools were used. Beauty is for your eyes to judge.
- **A full run is long** and uses more of your agent's allowance than a normal request. If it stops before "✓ ناجح" (passed), tell it to continue.
- **It publishes nothing** without your permission.

<details>
<summary><b>Generated images</b></summary>

<br>

If the agent has an image tool, it uses that. Otherwise it uses Nano Banana with your own Gemini key in `GEMINI_API_KEY`, which costs about 5 cents per image. This part is experimental.

</details>

<details>
<summary><b>The 14 tools and their licenses</b></summary>

<br>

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

</details>

<br>

Released under the [MIT](LICENSE) license.
