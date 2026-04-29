# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Task Management module** for One Krungthai — a chat-first task management tool embedded inside the One Krungthai Super App. The core UX insight: tasks live inside chat conversations, not the other way around.

This is a **POC** (Proof of Concept) stage.

---

## Tech Stack

| Layer | Choice |
|---|---|
| Frontend | React (PWA, mobile-first) |
| Runtime | Bun |
| Backend | Ruby on Rails (API mode) |
| Real-time | WebSocket (ActionCable) |
| Styling | TailwindCSS (expected) |

### Dev Commands

```bash
# Frontend
bun install
bun run dev
bun run build

# Backend
bundle install
rails db:create db:migrate
rails server

# Run a single test (Rails)
bundle exec rspec spec/path/to/spec.rb

# Run a single test (Frontend)
bun test path/to/test.tsx
```

---

## Design Language

Follow the **KTB One Krungthai** design system:
- **Color palette:** Blue gradient (light sky blue → deeper blue), white cards, accent blue (`#0066CC` range)
- **Typography:** Rounded, friendly — Thai + English bilingual labels
- **Components:** Rounded cards with subtle shadow, pill-shaped tabs/filters, floating `+` action button (top-right)
- **Mobile-first PWA** — design for 390px width first, then scale up for desktop
- Reference screenshots are in `/Users/natty/Downloads/KTB One Rev - Design (1)/`

---

## Architecture & Data Model Concepts

### Core Mental Model
```
Chat (conversation) ─┬─ Messages (text / image)
                     └─ Checklist (list of Tasks)
                              └─ Task ─┬─ Assignees (subset of chat members)
                                       ├─ Due date, Priority, Label
                                       └─ Attachments (images)
```

### Key Entities

**Chat**
- Creator becomes the default "assigner" (task owner)
- Assigner role can be transferred to another member
- Members can be added/removed after creation
- Removed members retain pending tasks in their "My Assignment" until the task is checked complete

**Task (Checklist Item)**
- Belongs to one Chat
- Assignable to one or more members — restricted to current chat members only
- Fields: title, description, due_date, priority, label, status (pending/done), attachments
- Images: show thumbnail in checklist view; full view in task detail
- Images sent in chat can be right-click → attached to an existing task in that chat

**Message**
- Belongs to Chat
- Types: `text`, `image`, `system` (e.g., "Natty checked off 'Submit report'")
- System messages auto-generated on task check/uncheck events

### Real-time Events (WebSocket via ActionCable)
- `message:new` — new chat message
- `task:updated` — check/uncheck, edit
- `task:created` — new task added to checklist
- `member:joined` / `member:left`

### Notifications
- In-chat system message on task check/uncheck
- Push notification to One Krungthai app (hook into platform's push service)

---

## Key Pages / Views

| View | Who sees it | Purpose |
|---|---|---|
| Chat list | Everyone | All chats the user belongs to |
| Chat detail | Members | Messages + Checklist panel side by side (or tab) |
| Task detail | Members | Full task info, attachments, edit |
| My Assignment | Everyone | All tasks assigned to me across all chats |
| Task Summary | Assigner | Who was assigned what + progress per chat |

---

## Business Rules

1. Only chat members can be assigned tasks — no outside assignments.
2. Chat creator = default assigner; can be changed via settings menu.
3. All members can add items to the checklist.
4. Removing a member from chat does NOT auto-complete their tasks — tasks remain in "My Assignment" until manually checked done.
5. Each chat has its own independent checklist (not shared across chats).
6. Notification fires to all chat members when any task is checked or unchecked.
