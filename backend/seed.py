from datetime import datetime, timedelta
from clock import utcnow
from database import SessionLocal, engine, Base
import models
from services.tags import get_or_create_tags

STEP = 48  # seconds between transcript lines (demo timing)

PEOPLE = {
    "Priya Sharma": "priya@example.com",
    "Rahul Verma": "rahul@example.com",
    "Ananya Iyer": "ananya@example.com",
    "Karan Mehta": "karan@example.com",
    "Sofia Rossi": "sofia@example.com",
    "Daniel Kim": "daniel@example.com",
}

MEETINGS = [
    {
        "tags": ["Roadmap", "Planning"],
        "title": "Q4 Product Roadmap Planning",
        "days_ago": 1, "hour": 3,
        "people": ["Priya Sharma", "Rahul Verma", "Ananya Iyer", "Karan Mehta"],
        "summary": "The team reviewed the Q4 roadmap and agreed to prioritise the search revamp and mobile onboarding. The analytics dashboard was moved to Q1 due to limited engineering capacity. Launch targets were set for mid-November.",
        "lines": [
            ("Priya Sharma", "Alright everyone, thanks for joining. Today we need to lock the Q4 roadmap, so let's start with what shipped last quarter."),
            ("Rahul Verma", "We shipped the new editor and the sharing flow. Adoption on sharing is around forty percent, which is higher than we expected."),
            ("Ananya Iyer", "On the design side, user interviews keep pointing at search. People can't find old meetings quickly."),
            ("Priya Sharma", "That matches the support tickets too. Search is our top complaint for the third month in a row."),
            ("Karan Mehta", "From engineering, a full search revamp is about six weeks. We would need to index transcripts properly instead of scanning them."),
            ("Priya Sharma", "Six weeks is acceptable. What would we have to drop to fit it in?"),
            ("Karan Mehta", "Honestly, the analytics dashboard. We cannot do both with the current team size."),
            ("Rahul Verma", "I'm fine moving analytics to Q1 as long as we tell the two customers who asked for it."),
            ("Ananya Iyer", "I'd also like mobile onboarding in Q4. Drop-off in the first session is almost fifty percent."),
            ("Priya Sharma", "Agreed, that's a quick win. Ananya, can you share a proposal by next Friday?"),
            ("Ananya Iyer", "Yes, I'll have wireframes and a short plan ready by then."),
            ("Priya Sharma", "Great. So the plan is search revamp, mobile onboarding, analytics moves to Q1. Launch target is mid November."),
        ],
        "actions": [
            ("Share mobile onboarding wireframes and plan", "Ananya Iyer", False, 7),
            ("Write technical design for transcript indexing", "Karan Mehta", False, 10),
            ("Notify customers that analytics moves to Q1", "Rahul Verma", True, 2),
        ],
        "topics": [("Last quarter recap", 0), ("Search revamp", 3), ("Trade-offs and analytics delay", 6), ("Mobile onboarding", 8), ("Final plan", 11)],
    },
    {
        "tags": ['Engineering', 'Standup'],
        "title": "Weekly Engineering Standup",
        "days_ago": 2, "hour": 5,
        "people": ["Karan Mehta", "Rahul Verma", "Daniel Kim"],
        "summary": "Quick sync on current work. The login bug is fixed and awaiting release. The database migration is blocked on staging access, which Daniel will resolve today.",
        "lines": [
            ("Karan Mehta", "Morning all. Let's go around quickly. Rahul, you first."),
            ("Rahul Verma", "I finished the login bug fix yesterday. It's merged and waiting for the next release."),
            ("Karan Mehta", "Nice. Any blockers on your side?"),
            ("Rahul Verma", "No blockers. Today I'm starting the file upload validation work."),
            ("Daniel Kim", "I'm blocked on the database migration. I don't have access to the staging environment yet."),
            ("Karan Mehta", "I'll ping the infra team right after this call. You should have access today."),
            ("Daniel Kim", "Thanks. Once I have access the migration should take about two hours."),
            ("Karan Mehta", "Remember the release freeze starts Thursday, so let's aim to merge everything by Wednesday."),
            ("Rahul Verma", "Understood. I'll prioritise the upload validation so it makes the release."),
            ("Karan Mehta", "Perfect, that's all from me. Thanks everyone."),
        ],
        "actions": [
            ("Request staging access for Daniel", "Karan Mehta", True, 0),
            ("Run database migration on staging", "Daniel Kim", False, 1),
            ("Merge upload validation before release freeze", "Rahul Verma", False, 4),
        ],
        "topics": [("Login bug status", 1), ("Migration blocker", 4), ("Release freeze", 7)],
    },
    {
        "tags": ['Sales', 'Customer'],
        "title": "Customer Discovery Call - Acme Corp",
        "days_ago": 4, "hour": 2,
        "people": ["Priya Sharma", "Sofia Rossi"],
        "summary": "Sofia from Acme described how her team loses track of decisions made in meetings. She wants automatic action item tracking and Slack notifications. Acme is interested in a pilot with around thirty users.",
        "lines": [
            ("Priya Sharma", "Thanks for making time, Sofia. I'd love to hear how your team handles meetings today."),
            ("Sofia Rossi", "Mostly manual notes. Someone volunteers to write things down, but follow-ups often get lost."),
            ("Priya Sharma", "How often does that happen? Any recent example?"),
            ("Sofia Rossi", "Last month we forgot a client deadline because nobody owned the action item. It was embarrassing."),
            ("Priya Sharma", "That's exactly the problem we want to solve. Would automatic action items with owners help?"),
            ("Sofia Rossi", "Definitely. And if the tasks could reach us in Slack, that would be ideal."),
            ("Priya Sharma", "Slack notifications are on our roadmap. I can't promise a date yet, but it's a priority."),
            ("Sofia Rossi", "Understood. What would a pilot look like for us?"),
            ("Priya Sharma", "We could start with about thirty users for four weeks and review results together."),
            ("Sofia Rossi", "That works. Please send over a proposal and pricing and I'll take it to my director."),
        ],
        "actions": [
            ("Send pilot proposal and pricing to Sofia", "Priya Sharma", False, 3),
            ("Share Slack integration timeline", "Priya Sharma", False, 7),
        ],
        "topics": [("Current process", 1), ("Missed deadline story", 3), ("Slack integration", 5), ("Pilot discussion", 8)],
    },
    {
        "tags": ['Marketing', 'Campaign'],
        "title": "Marketing Campaign Kickoff",
        "days_ago": 6, "hour": 4,
        "people": ["Ananya Iyer", "Sofia Rossi", "Daniel Kim", "Priya Sharma"],
        "summary": "Kickoff for the December campaign. The team chose a short video series and a webinar as the main channels, with a budget cap of two thousand dollars for paid ads. First creative drafts are due in two weeks.",
        "lines": [
            ("Priya Sharma", "Welcome to the campaign kickoff. The goal is to increase trial signups by twenty percent in December."),
            ("Sofia Rossi", "My suggestion is a short video series. People respond better to quick product demos than long blog posts."),
            ("Daniel Kim", "Agreed, and we can reuse clips from the demo recordings we already have."),
            ("Ananya Iyer", "I can design the thumbnails and the landing page. I need the final messaging first though."),
            ("Priya Sharma", "Let's finalise messaging this week. Sofia, can you draft it?"),
            ("Sofia Rossi", "Yes, I'll share a draft by Thursday."),
            ("Daniel Kim", "What about paid ads? Do we have a budget?"),
            ("Priya Sharma", "Cap it at two thousand dollars for now. We'll scale up if the numbers look good."),
            ("Daniel Kim", "Also, a webinar in the second week could bring in higher quality leads."),
            ("Priya Sharma", "Good idea. Let's plan it. First drafts of all creatives are due in two weeks."),
        ],
        "actions": [
            ("Draft campaign messaging", "Sofia Rossi", False, 3),
            ("Design landing page and thumbnails", "Ananya Iyer", False, 10),
            ("Plan December webinar", "Daniel Kim", False, 8),
        ],
        "topics": [("Campaign goal", 0), ("Video series", 1), ("Ad budget", 7), ("Webinar", 8)],
    },
    {
        "tags": ['Design', 'Mobile'],
        "title": "Design Review: Mobile App Redesign",
        "days_ago": 9, "hour": 6,
        "people": ["Ananya Iyer", "Rahul Verma", "Karan Mehta"],
        "summary": "Ananya presented the new mobile navigation with a bottom tab bar. The team liked the simplified layout but raised concerns about accessibility of small icons. Decision: increase icon size and add labels, then run a quick usability test.",
        "lines": [
            ("Ananya Iyer", "Thanks for joining. I'll walk through the new mobile navigation. The main change is a bottom tab bar with four items."),
            ("Rahul Verma", "That's much cleaner than the hamburger menu. Everything is one tap away."),
            ("Karan Mehta", "From an engineering view it's easy to build. Do we need custom animations for the tab switching?"),
            ("Ananya Iyer", "Nothing custom. A simple fade is enough for the first version."),
            ("Rahul Verma", "My concern is the icons. They look small and without labels some people might not understand them."),
            ("Ananya Iyer", "Fair point. I can increase the size and add text labels under each icon."),
            ("Karan Mehta", "We should also check contrast ratios. A few of the grey colours look too light."),
            ("Ananya Iyer", "I'll run them through an accessibility checker and fix anything failing."),
            ("Rahul Verma", "Can we test this with real users before we build it?"),
            ("Ananya Iyer", "Yes, I'll set up a quick usability test with five users next week."),
        ],
        "actions": [
            ("Increase icon size and add labels", "Ananya Iyer", True, 1),
            ("Run accessibility contrast check", "Ananya Iyer", False, 3),
            ("Schedule usability test with five users", "Ananya Iyer", False, 6),
        ],
        "topics": [("New navigation", 0), ("Icon concerns", 4), ("Accessibility", 6), ("User testing", 8)],
    },
]


def seed(reset: bool = True) -> None:
    """Fill the database with demo data.

    reset=True wipes every table first (what `python seed.py` does).
    reset=False is used on server start-up and only runs if there are no meetings yet.
    """
    if reset:
        Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()

    people = {n: models.Participant(name=n, email=e) for n, e in PEOPLE.items()}
    db.add_all(people.values())

    now = utcnow()
    for m in MEETINGS:
        meeting = models.Meeting(
            title=m["title"],
            date=now - timedelta(days=m["days_ago"], hours=m["hour"]),
            duration_sec=len(m["lines"]) * STEP + 30,
            summary=m["summary"],
        )
        meeting.participants = [people[n] for n in m["people"]]

        for i, (speaker, text) in enumerate(m["lines"]):
            meeting.segments.append(models.TranscriptSegment(
                speaker=speaker, start_sec=i * STEP, end_sec=i * STEP + STEP - 8, text=text))

        for text, assignee, done, due in m["actions"]:
            meeting.action_items.append(models.ActionItem(
                text=text, assignee=assignee, done=done, due_date=now + timedelta(days=due)))

        for title, idx in m["topics"]:
            meeting.topics.append(models.Topic(title=title, start_sec=idx * STEP))

        meeting.tags = get_or_create_tags(db, m["tags"])
        db.add(meeting)
        db.flush()  # assigns ids so we can attach annotations below

        # a few demo annotations on the first meeting so the feature is visible out of the box
        if m is MEETINGS[0]:
            seg = meeting.segments
            meeting.annotations += [
                models.Annotation(segment_id=seg[3].id, kind="highlight", start_sec=seg[3].start_sec, end_sec=seg[3].end_sec),
                models.Annotation(segment_id=seg[6].id, kind="soundbite", start_sec=seg[6].start_sec, end_sec=seg[6].end_sec),
                models.Annotation(segment_id=seg[8].id, kind="comment", body="Let's pull the exact drop-off numbers before the proposal.",
                                  start_sec=seg[8].start_sec, end_sec=seg[8].end_sec),
            ]

    NOTICES = [
        ("Updates", "mail", "New in Email Assistant", "Rules, custom labels, and suspicious email flagging.", "Try now", True, 140),
        ("Updates", "video", "Meet FredBots: live webinar Dec 10", "Give Fred a job he can keep doing. See one built live at 4 PM UTC.", "Save Your Spot", True, 150),
        ("Status", "calendar", "Transcript ready", "Q4 Product Roadmap Planning has been processed.", None, False, 1500),
    ]
    for tab, icon, title, body, action, unread, mins_ago in NOTICES:
        db.add(models.Notification(
            tab=tab, icon=icon, title=title, body=body, action=action, unread=unread,
            created_at=now - timedelta(minutes=mins_ago),
        ))

    db.commit()
    db.close()
    print(f"Seeded {len(MEETINGS)} meetings and {len(PEOPLE)} participants.")


def seed_if_empty() -> None:
    """Hosted servers (e.g. Render's free tier) start with an empty SQLite file, so fill it once."""
    with SessionLocal() as db:
        has_data = db.query(models.Meeting).first() is not None
    if not has_data:
        seed(reset=False)


if __name__ == "__main__":
    seed(reset=True)
