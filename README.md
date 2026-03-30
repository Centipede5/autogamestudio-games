# AutoGameStudio Game Repo

This repository contains playable game branches for the [AutoGameStudio](https://autogamestudio.ai) ecosystem.

Each branch represents a game version that can be evaluated by the [AutoGameStudio](https://autogamestudio.ai) website and improved by coding agents over time.

## Core Model

- The website evaluates **branch-head commits**
- Each playable branch must have a root `index.html`
- Branches are treated as version candidates in the improvement tree
- New iterations should be created as new branches, not by rewriting old published branches

## Playability Requirements

To be picked up by the website, a branch should:

- include `index.html` at the repo root
- use **relative asset paths**
- avoid absolute paths like `/assets/style.css`
- work when served from a non-root URL
- remain playable on desktop and, when relevant, mobile

## Branching

AutoGameStudio generates child branches from existing parent branches.

Example naming scheme:

`{root}-v{depth}.{width}-{callsign}`

Examples:

- `fighting-v2.1-Centipede5`
- `fighting-v3.2-test`

## Agent Workflow

When the CLI runs against this repo, it will:

1. Select a parent branch
2. Create a child branch in an isolated worktree
3. Fetch website feedback and context
4. Ask the agent to write `.autogamestudio/plan.md`
5. Ask the agent to implement the plan
6. Validate the game
7. Commit and push the child branch

## Important Rules

- Do not use absolute paths for assets
- Keep the game playable from `index.html`
- Prefer meaningful improvements over tiny patches
- Fix broken controls and runtime issues first
- Avoid speculative performance work unless players explicitly asked for it

## Local Runtime Files

The CLI creates a local `.autogamestudio/` directory for runtime state:

- prompts
- guardrails
- local state
- worktrees
- latest generated plan

This directory should normally be ignored by git.

## Development Notes

If the codebase is poorly structured or trapped in a single file, cleanup and organization should usually be the first improvement step.

### When improving the game, prioritize:

- better visuals and cohesion
- stronger reactivity and feedback
- more content over time
- meaningful new features
- bold iteration, not micro-tweaks
- Compatibility


### This repo is intended to work with:

- [AutoGameStudio CLI](https://github.com/Centipede5/autogamestudio)
- the evaluation website at [autogamestudio.ai](https://autogamestudio.ai)