# Writing Streak Tracker — Product Specification

## 1. Product Summary

A web app for a group of 9 friends who participate in a daily writing challenge.

Participants:
- Sahil
- Myst
- Prakhar
- Srishti
- Ashmitha
- Mazin
- Totah
- Tan
- Twinkle
- Fathima
- Mahrukh
- Roshan
- Aniket
- Loretta

Members submit writing once per day to keep their personal streak alive.

The app tracks:
- **Personal streaks** for each member
- **Group streak** for the whole challenge
- **Submission history**
- **GitHub-style heatmaps** for each member

---

## 2. Core Rules

### 2.1 Personal Streak
A member’s personal streak increases when that member submits for the day.

Rules:
- If the member submits on consecutive days, streak continues
- If the member misses a day, the streak resets
- Best streak should be stored separately

### 2.2 Group Streak
The group streak is **binary per day**.

A day is considered complete for the group if **at least one person submits** for that day.

Rules:
- **1 or more submissions on a day** = group day complete
- **0 submissions on a day** = group day incomplete
- If a day is complete, the group streak continues
- If no one submits on a day, the group streak resets

Important:
- The group streak does **not** depend on how many people submitted
- The group streak does **not** require all members to submit
- The group streak only checks whether the day has at least one submission

---

## 3. Product Goals

The app should make it easy to see:
- Whether today is complete for the group
- Who submitted today
- Each member’s personal streak
- The current group streak
- Past submission activity
- Overall consistency over time

The experience should feel motivating, simple, and habit-focused.

---

## 4. Main Screens

### 4.1 Dashboard
The dashboard is the main landing page.

It should show:

#### Group Streak Card
A large, prominent card showing:
- Current group streak
- A flame icon or similar visual
- Whether today is already complete

Example:
- `Current Group Streak: 23 Days`
- `Today: Complete`

#### Today Status Card
Shows whether the day is complete.

Possible states:
- `Today is complete`
- `Today is incomplete`
- `1 submission today`
- `No submissions yet`

#### Member Summary Table
A table listing each member with:
- Name
- Personal streak
- Last submission date
- Today status

This is for visibility only.  
It does **not** determine the group streak.

---

### 4.2 Member Profile Page
Each member gets a detailed profile page.

Should show:
- Member name
- Current personal streak
- Best streak
- Total submissions
- Missed days
- Success rate
- Heatmap calendar
- Recent submission timeline

#### Heatmap
A GitHub-style contribution graph showing daily activity.

Each square represents one day:
- Submitted
- Not submitted

Hover or tap should reveal:
- Date
- Status

---

### 4.3 Members Page
A page showing all 9 members as cards.

Each member card should show:
- Name
- Current streak
- Best streak
- Last submission
- Whether they submitted today

Clicking a card opens the member profile page.

---

## 5. User Actions

### 5.1 Submit Writing
A member can submit writing for the current day.

Submission should:
- Mark that member as complete for the day
- Update the member’s personal streak
- Potentially complete the group day if it is the first submission of the day

### 5.2 Undo Submission
A member may undo today’s submission.

Undo should:
- Remove that member’s completion for today
- Recalculate their personal streak if needed
- Recalculate group completion for the day

### 5.3 View Progress
Users can view:
- Their own streak
- Group streak
- Submission history
- Heatmap activity

---

## 6. Data Model

### 6.1 Member
Fields:
- `id`
- `name`
- `currentStreak`
- `bestStreak`
- `lastSubmissionDate`
- `createdAt`

### 6.2 Submission
Fields:
- `id`
- `memberId`
- `day`
- `submittedAt`

A member should have at most one submission per day.

---

## 7. Streak Logic

### 7.1 Personal Streak Logic
For each member:

- If they submit today and also submitted yesterday, increment streak
- If they submit today but did not submit yesterday, streak becomes 1
- If they do not submit by the end of the day, streak resets

### 7.2 Group Streak Logic
For the group:

- If at least one submission exists for the day, the day is complete
- If no submission exists for the day, the day is incomplete
- Group streak increments only when the day is complete
- Group streak resets when a day has zero submissions

Pseudo logic:

```text
if submissions_for_today >= 1:
    group_day_complete = true
    group_streak continues
else:
    group_day_complete = false
    group_streak resets
