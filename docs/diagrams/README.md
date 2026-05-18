# Diagrams — Visual Documentation

This folder contains 10 professional SVG diagrams covering the InfoTech-Next architecture, workflows, and timeline. They're designed to be readable by **both non-technical stakeholders and senior engineers**.

## How to view

- **In GitHub:** SVG files render inline in the browser — just click the file.
- **In docs:** Embed with `![Title](./diagrams/01-system-context.svg)` in any Markdown file.
- **As images:** Open in any browser. Scales to any zoom level without pixelation.
- **To edit:** Open in [draw.io](https://app.diagrams.net) → Import SVG, or any text editor (they're hand-authored XML).

## The 10 diagrams

| #   | Diagram                                                    | Audience             | What it answers                                   |
| --- | ---------------------------------------------------------- | -------------------- | ------------------------------------------------- |
| 1   | [System Context](./01-system-context.svg)                  | Everyone             | Who uses this system and what does it depend on?  |
| 2   | [System Architecture](./02-system-architecture.svg)        | Engineers            | What are the layers and where does the code live? |
| 3   | [Database ERD](./03-database-erd.svg)                      | Engineers, DBAs      | What's the data model? How do tables relate?      |
| 4   | [Customer Journey](./04-customer-journey.svg)              | Everyone             | What does a customer experience, step by step?    |
| 5   | [Bot Decision Flow](./05-bot-decision-flow.svg)            | Mixed                | How does the AI decide what to do?                |
| 6   | [Sequence: Chat](./06-sequence-chat.svg)                   | Engineers            | Exactly what happens for one chat message?        |
| 7   | [Sequence: Lead Creation](./07-sequence-lead-creation.svg) | Engineers            | How does a lead get from bot to owner phone?      |
| 8   | [Deployment Topology](./08-deployment-topology.svg)        | Engineers, DevOps    | Where does each part run in production?           |
| 9   | [Provider Abstraction](./09-provider-abstraction.svg)      | Engineers, reviewers | How does vendor swapping actually work?           |
| 10  | [Project Phases](./10-project-phases.svg)                  | Everyone             | What's the timeline and what's done?              |

## Design principles

Every diagram in this set follows the same conventions:

### Color palette (intentional, minimal)

- **Navy `#1F3864`** — primary structure, headings, main flow
- **Green `#385723` / `#E2EFDA`** — success paths, completed work, "default active"
- **Yellow `#806000` / `#FFF2CC`** — clarifying steps, parallel work, interfaces
- **Red `#C00000` / `#FCE4D6`** — anti-patterns, declines, risk
- **Grey `#595959` / `#F2F2F2`** — supporting detail, secondary elements

### Typography

- **System font** (Arial) — renders identically everywhere, no font loading dependency
- **Title 22pt bold** — single per diagram
- **Subtitle 13pt italic** — explains audience and purpose
- **Body 11-12pt** — labels and descriptions

### Conventions

- **Solid lines** — synchronous calls / direct relationships
- **Dashed lines** — async / fire-and-forget / optional relationships
- **Rounded corners** on actor boxes, square corners on data tables
- **Top-down or left-to-right** reading direction (no diagonal flows)
- **Legend at bottom** of every diagram

## Why SVG (and not PNG / Mermaid / draw.io)

| Format           | Pros                                                                | Cons                                                       | Verdict                  |
| ---------------- | ------------------------------------------------------------------- | ---------------------------------------------------------- | ------------------------ |
| **SVG** (chosen) | Scalable, version-controllable as text, editable, renders in GitHub | Hand-authoring is verbose                                  | ✓ Best for documentation |
| PNG              | Universal                                                           | Pixelated when zoomed, no source control diff, bloats repo | ✗                        |
| Mermaid          | Code-as-diagram                                                     | Limited styling, can't match this level of polish          | ✗                        |
| draw.io          | Easy to edit                                                        | Binary format, hard to diff in PR                          | ✗                        |

SVGs in this folder can be edited two ways:

1. **Open in draw.io** → Import → make changes → Export SVG (round-trips well)
2. **Edit XML directly** in VS Code / Cursor (you can see exactly what changed in git diff)

## Maintenance

When the design evolves:

- Update the matching ADR or design doc first
- Update the diagram to match
- Reference the diagram in PR descriptions where relevant
- Keep the diagram self-contained — don't make readers chase other docs to understand it

## Embedding examples

In a markdown file:

```markdown
## Architecture overview

![System Architecture](./diagrams/02-system-architecture.svg)

The system uses hexagonal architecture...
```

In HTML:

```html
<img src="./diagrams/02-system-architecture.svg" alt="System Architecture" />
```
