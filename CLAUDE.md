# AgenticKanban - Multi-Agent AI Marketing HQ

## Project Overview
A multi-agent AI system ("HQ") that runs 13 AI agents as a coordinated marketing team. Agents work autonomously on heartbeat schedules, review each other's work through a peer review system, and track everything in a database. Inspired by Game of Thrones characters.

## Architecture
- **Runtime**: Cloudflare Containers (maximum instance size)
- **Database**: PocketBase (tasks, comments, documents, activity logs, goals)
- **AI Model**: Claude API (via Anthropic SDK)
- **Agent Framework**: OpenClaw-inspired agent workspaces
- **Scheduling**: Cron-based heartbeats (every 10-15 minutes, staggered)
- **Notifications**: Telegram bot integration
- **Language**: TypeScript / Node.js

## Task Workflow
`backlog → todo → in_progress → peer_review → review → approved → done`

Each state has gates. Agents can't skip peer review. Boss (Jon) can't approve without all reviewers signing off. Only the human user moves tasks to "done".

## Agent Team (from Westeros)
| Agent | Role | Specialty |
|-------|------|-----------|
| Jon Snow | Boss | Coordinates workflow, creates tasks, promotes reviewed work |
| Tyrion | Content Writer | Tweets, threads, blog posts, landing pages |
| Varys | Researcher | Web research, competitor analysis, data mining |
| Daenerys | Strategist | Campaign planning, positioning, goal setting |
| Arya | Executor | Publishes content, runs automation |
| Sansa | Designer | Design briefs, visual concepts |
| Sandor | Devil's Advocate | Brutal honest feedback, catches BS |
| + 6 more | Various | TBD based on needs |

## Key Concepts
- **Heartbeat Protocol**: Each agent runs on a scheduled interval, reviews others first, then works on own tasks
- **SOUL.md**: Each agent has personality + role definition files
- **Goals**: Long-term objectives that auto-generate daily tasks via Jon (boss agent)
- **Peer Review**: Only agents assigned to the same goal review each other's work

## Development Notes
- User is a product designer, not a developer — explain changes clearly
- Make incremental changes, not large modifications
- Always explain the "why" behind code decisions
