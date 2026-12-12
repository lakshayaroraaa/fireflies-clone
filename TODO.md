# TODO

## Done
- [x] Database schema, seed data (5 meetings), FastAPI backend
- [x] Meetings CRUD, search, filters (title / participant / date range), sort
- [x] Action items CRUD
- [x] Dark Fireflies-style UI (icon rail, channels sidebar, top bar, promo banner)
- [x] Notification panel (tabs, unread, clear all) backed by the database
- [x] Capture menu, "Add to live meeting" modal (mocked)
- [x] Meeting detail page: simulated player, clickable transcript, transcript search, speaker filter, summary, outline, action items
- [x] Create meeting from pasted transcript or uploaded .txt / .vtt / .json
- [x] Generated summary, action items and topics; Regenerate button
- [x] Edit and delete meeting, toasts

## Left (core)
- [ ] Check everything in the browser and fix anything that looks off
- [ ] README: setup, tech stack, architecture, database schema, API overview, assumptions
- [ ] Deploy: backend on Render (seed on startup), frontend on Vercel (NEXT_PUBLIC_API_URL), CORS for the Vercel domain
- [ ] Submit GitHub repo link + deployed link

## Bonus (from assignment)
- [ ] Comments / highlights / soundbites on transcript segments
- [ ] Export transcript or summary (PDF / Markdown / TXT)
- [ ] Global search across all meetings
- [ ] Tags / topics and filtering by them
- [ ] LLM "ask a question about this meeting" chat (Ask Fred panel is the placeholder)
- [x] Dark mode (default theme)
