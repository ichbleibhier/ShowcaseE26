# Adaptive training and scheduling: the owner's brief (8 Dec 2026, verbatim summary)

The owner's full message is kept below as the brief for lane AS. Binding points:
- A real user missed a workout; the next day was a rest day; he wanted to do the missed workout and the
  app did not let him, so he used an outside script. Find out why the existing missed-workout and
  rest-day handling failed him.
- Support both habits: skip a missed workout and carry on (the owner's own habit), or do every workout
  in order. Investigate Fixed, Rolling and Adaptive scheduling; rename, merge or simplify if better.
- Evidence first: systematic reviews, meta-analyses, RCTs on volume, frequency, recovery, proximity to
  failure, missed sessions, deloads. Separate strong evidence, weak evidence, coaching heuristics and
  assumptions. Cite sources. No fake precision (no "every muscle needs 48 h", no invented weights).
- Missed-workout help at the right time, plain kind copy, never guilt. Options: do it today, shift the
  sequence, keep the schedule, pick a day, see other options. Explain only with real data
  ("Why this?"). The user is always in control; preview before applying; undo; can turn it off.
- Muscle coverage: direct vs indirect sets (research fractional sets), planned vs done, repeated gaps.
- Recovery-aware but honest about what the app cannot know. Never push extra volume to make up for a
  miss, never encourage training through pain, illness or injury.
- Long-term patterns (always missing Mondays, a muscle always short) lead to suggestions, never silent
  program changes.
- Goals (hypertrophy, strength, general, maintain, priority muscles) and experience level matter.
- Data integrity: planned date vs actual date, missed, skipped, rescheduled, partial, extra, rest.
  Rescheduling must not duplicate history, inflate volume, break records, progression, achievements,
  calendar, sync or web/phone parity.
- One shared, deterministic engine (no LLM, no paid API), testable; web and phone behave the same.
- Tests: simulated users (beginner to advanced, strength/hypertrophy, chaotic and strict schedules,
  frequent missers, limited days) over weeks and months; compare old vs new on identical histories;
  do not claim simulated results prove more muscle.
- Privacy: collect nothing new that is not needed; no diagnosis; no guarantees.
- Phases: audit, research, design, build, integrate, test, refine, final review with screenshots,
  test results, limitations, open owner decisions and how to try it. Deliver working functionality.

---

## The owner's message, verbatim

Element 26 — Intelligent Adaptive Training & Workout Scheduling System

1. Primary Objective

I want you to design and fully implement an intelligent, scientifically informed adaptive workout scheduling system for Element 26.

The objective is to evolve Element 26 beyond a conventional workout tracker into a training platform that intelligently adapts to the user’s life, training habits, recovery, availability, and long-term fitness goals.

The system should help users maximize sustainable muscle hypertrophy, strength development, balanced muscular development, recovery, and long-term training consistency.

You have substantial creative, technical, design, and scientific freedom throughout this project. Do not treat my suggestions as rigid implementation requirements if you discover a scientifically superior, more intuitive, or more technically reliable solution.

Challenge my assumptions, identify weaknesses in my proposed system, research better alternatives, and implement the strongest evidence-based solution possible.

2. Background and Current Problem

A real Element 26 user recently identified an issue with the current workout scheduling system:

* He missed a scheduled workout.
* The following day was a scheduled rest day.
* He wanted to complete the missed workout instead of taking another rest day.
* The application did not intuitively allow him to resume the missed workout.
* He reported having to use an externally generated script to adjust his schedule.
* He raised a valid concern that repeatedly missing the same workout could result in certain muscle groups receiving insufficient training.

Personally, I usually skip a missed workout and continue with the next scheduled day. However, other users prefer completing every workout in their programmed sequence.

Both training approaches should be supported.

Element 26 should accommodate different training preferences without requiring users to manually reconstruct their programs or use external workarounds.

Investigate the existing functionality before making changes. Determine why the existing missed-workout and rest-day functionality did not work as expected for this user.

3. Scientific Research and Evidence-Based Foundation

Before implementing the system, conduct comprehensive research into current exercise science and resistance training literature.

Prioritize:

* Systematic reviews.
* Meta-analyses.
* Randomized controlled trials.
* Peer-reviewed exercise science research.
* Recognized sports science organizations.
* Evidence-based resistance training recommendations.

Research the following subjects:

* Muscle hypertrophy.
* Strength development.
* Weekly training volume.
* Training frequency.
* Volume distribution across training sessions.
* Direct and indirect muscle stimulation.
* Muscle-specific recovery.
* Local muscular fatigue.
* Systemic fatigue.
* Exercise selection and sequencing.
* Proximity to muscular failure.
* RIR and RPE.
* Progressive overload.
* Training performance trends.
* Training adherence.
* Autoregulation.
* Individual differences in recovery.
* Training experience.
* Deloading and fatigue management.
* Effects of missed workouts.
* Fixed versus rolling training schedules.
* Rescheduling resistance training sessions.
* Minimum effective training doses.
* Diminishing returns from excessive training volume.
* Consecutive training days and overlapping muscle groups.

Do not blindly follow popular fitness advice or assume that maximizing training frequency or volume automatically maximizes gains.

Distinguish between strong scientific evidence, preliminary evidence, practical coaching heuristics, and assumptions.

Do not present speculative recovery estimates, volume thresholds, or muscle activation percentages as established scientific facts.

Document your sources, explain how the research informs the scheduling logic, and provide citations for important scientific decisions.

If the scientific literature suggests a better approach than anything proposed in this prompt, you have permission to pursue it.

4. Intelligent Scheduling Modes

Investigate implementing the following three scheduling approaches. You may rename, restructure, combine, or improve them if doing so creates a better experience.

A. Fixed Schedule

For users who prefer a predictable weekly routine.

* Workouts remain associated with scheduled weekdays.
* Missing a workout does not automatically shift the program.
* Users can continue with the next scheduled workout.
* Missed workouts remain accessible.
* Users can manually reschedule or complete missed sessions.
* The application can identify recurring gaps in muscle group training without unnecessarily interrupting the user.

B. Rolling Schedule

For users who prefer completing workouts sequentially.

* Workouts follow a programmed sequence rather than being strictly tied to weekdays.
* Missing a workout does not necessarily remove it from the training sequence.
* The next training session can resume the unfinished workout.
* Rest days and recovery requirements are intelligently accommodated.
* Users can maintain preferred training days and availability constraints.

Do not implement rolling scheduling as a simplistic system that blindly moves every workout forward regardless of recovery, fatigue, or user availability.

C. Adaptive Schedule

This should potentially become the most advanced scheduling option within Element 26.

The system should intelligently recommend the most appropriate training session based on:

* Recently completed workouts.
* Missed workouts.
* Upcoming scheduled sessions.
* Muscle groups recently trained.
* Estimated training volume.
* Exercise overlap.
* User training goals.
* Training experience.
* Recent performance.
* Recovery information, where available.
* Preferred training days.
* Available training time.
* User-defined scheduling constraints.
* Historical training consistency.

The system should determine whether it is more appropriate to:

* Complete a missed workout today.
* Continue with the originally scheduled workout.
* Move a missed workout to an upcoming rest day.
* Shift the remaining workout sequence.
* Swap two upcoming sessions.
* Modify an upcoming session.
* Redistribute a reasonable amount of missed training volume.
* Recommend additional recovery.
* Skip the missed workout entirely.

These are examples, not limitations.

Design the most scientifically defensible and practical decision-making system possible.

5. Intelligent Missed-Workout Handling

When a user misses a workout, Element 26 should recognize the situation and provide useful options at the appropriate time.

Do not unnecessarily wait until a scheduled rest day arrives before offering assistance.

For example:

You missed your Shoulders & Arms workout yesterday. Today is a scheduled rest day. Based on your recent training and upcoming schedule, completing that session today may be appropriate.

Potential actions:

* Reschedule for today.
* Shift my workout sequence.
* Keep my original schedule.
* Choose another day.
* View other recommendations.

The recommendation should adapt to the actual circumstances rather than displaying generic text.

If rescheduling would create excessive overlap with a recently trained muscle group, compromise recovery, or disrupt a higher-priority session, the application should explain this and suggest a better alternative.

Users should always remain in control.

Avoid making users feel guilty for missing workouts. A missed workout is not a failure, and additional rest is sometimes the most productive decision.

6. Muscle Group Training Intelligence

Develop or improve a system that understands how exercises contribute to different muscle groups.

Investigate tracking:

* Primary muscles.
* Secondary muscles.
* Direct training sets.
* Indirect training stimulus.
* Recent training exposure.
* Planned versus completed training volume.
* Historical muscle group coverage.
* Training frequency.
* Relevant exercise overlap.
* Performance trends.

For example, missing a dedicated arm workout may not be equally consequential for every user.

Someone who has already completed substantial pulling and pressing exercises may have received meaningful indirect arm stimulation. Another user may have received very little relevant stimulus.

The scheduling system should recognize this distinction where the available data supports it.

Avoid simplistic assumptions such as treating every indirect set as equivalent to a direct set. Research whether fractional set accounting or another approach is scientifically justified and practical.

Do not introduce false precision.

7. Recovery-Aware Scheduling

Develop a scientifically informed recovery model that considers available information without pretending to know the user’s exact physiological recovery state.

Potential inputs include:

* Time since the last relevant training session.
* Recently completed exercises.
* Training volume and intensity.
* Proximity to failure.
* Recent performance changes.
* Consecutive training days.
* User-reported soreness.
* User-reported fatigue.
* Sleep information, if already available and appropriately authorized.
* Training experience.
* Historical individual responses.

Distinguish between muscle-specific fatigue and broader fatigue where practical.

Do not rely exclusively on arbitrary universal rules such as assuming every muscle requires exactly 48 hours of recovery.

Where data is missing, use conservative, transparent defaults.

The application should never encourage users to compensate for missed workouts by performing excessive training volume or ignoring pain, illness, injury, or significant fatigue.

The goal is sustainable long-term progress, not maximizing short-term workload.

8. Long-Term Adaptive Intelligence

The system should not only react to individual missed workouts but also identify recurring patterns.

For example:

* A user frequently misses Monday workouts.
* A particular muscle group consistently receives less training than planned.
* A user’s schedule repeatedly creates overlapping sessions.
* A user consistently performs fewer sessions than their program requires.
* A user’s training performance declines across several sessions.
* A user regularly reschedules workouts to the same alternative day.

Element 26 could intelligently recommend:

* Changing preferred training days.
* Redistributing workouts.
* Switching to a rolling schedule.
* Adjusting the workout split.
* Reducing unnecessary training volume.
* Improving workout distribution.
* Revising recovery periods.
* Selecting a more realistic training frequency.

For example:

We’ve noticed that Mondays are difficult for you to train consistently. Moving your Monday session to Tuesday and adjusting the remaining schedule may help you maintain more consistent muscle group coverage.

These recommendations should be based on meaningful patterns rather than isolated events.

Do not automatically make major program changes without user authorization.

9. Goal-Specific Adaptation

The scheduling engine should consider the user’s primary training objective.

Potential objectives include:

* Muscle hypertrophy.
* Maximum strength.
* General fitness.
* Balanced muscular development.
* Maintaining muscle.
* Improving training consistency.
* Prioritizing specific muscle groups.

A strength-focused user may benefit from different exercise sequencing and fatigue management than a hypertrophy-focused user.

A beginner may need a simpler and more conservative approach than an experienced lifter.

Investigate how the existing Element 26 goal and program systems can support individualized scheduling.

Do not assume that every user wants the same training outcome.

10. User Experience and Interface Design

The experience must feel premium, effortless, modern, and beginner-friendly.

Maintain the established Element 26 visual identity while exercising creative freedom over the interaction design.

The system should feel like an intelligent training assistant rather than a complicated calendar management tool.

Prioritize:

* Minimal user effort.
* Clear recommendations.
* Simple language.
* Immediate understanding.
* Progressive disclosure.
* Beautiful visual hierarchy.
* Smooth and purposeful animations.
* Accessible controls.
* Clear schedule previews.
* Easy manual overrides.
* Consistent behavior across platforms.

Avoid overwhelming beginners with complex scientific terminology or excessive statistics.

Advanced users should be able to inspect the reasoning behind recommendations when desired.

Consider a simple expandable explanation such as:

Why this recommendation?

* Your missed workout targets muscles that have received less training recently.
* Today was originally a rest day.
* Your recent sessions suggest this adjustment may be appropriate.
* Your upcoming workout schedule can remain unchanged.

Only display explanations supported by the actual available data.

Do not invent personalized scientific insights.

11. Schedule Preview and User Control

Before applying meaningful schedule changes, allow users to understand their consequences.

Consider a visual comparison between:

* Original schedule.
* Proposed schedule.
* Completed workouts.
* Missed workouts.
* Rescheduled workouts.
* Rest days.
* Upcoming sessions.

Users should be able to:

* Accept a recommendation.
* Reject a recommendation.
* Manually select another workout.
* Reschedule a session.
* Restore the previous schedule.
* Undo accidental changes.
* Change scheduling preferences.
* Disable adaptive recommendations.

Investigate whether minor schedule changes can be automatically applied when users explicitly enable that behavior.

Never silently overwrite completed workout history.

12. Workout History and Data Integrity

Maintain a clear distinction between:

* The originally planned workout date.
* The actual workout completion date.
* Missed workouts.
* Skipped workouts.
* Rescheduled workouts.
* Partially completed workouts.
* Manually added workouts.
* Programmed rest days.

A workout performed on Tuesday that was originally scheduled for Monday must be recorded as actually performed on Tuesday.

Ensure that rescheduling does not:

* Duplicate workout history.
* Artificially inflate training volume.
* Corrupt personal records.
* Incorrectly modify progression.
* Break training analytics.
* Incorrectly award achievements.
* Damage historical calendar data.
* Produce synchronization conflicts.
* Create inconsistencies between web and native applications.

Investigate all dependencies throughout the existing codebase.

13. Technical Architecture

Before implementing anything, thoroughly audit the existing Element 26 architecture.

Inspect:

* Workout scheduling logic.
* Workout program data structures.
* Calendar functionality.
* Workout completion logic.
* Exercise and muscle group databases.
* User preferences.
* Training analytics.
* Progression systems.
* Personal records.
* Existing rest-day handling.
* Existing missed-workout functionality.
* Data persistence.
* Authentication and synchronization.
* Web application.
* Native mobile application.
* Existing feature-gap documentation.
* Existing owner decisions and development constraints.

Do not build an isolated feature that conflicts with existing systems.

Prefer a centralized, reusable scheduling engine with consistent behavior across supported platforms.

Where practical, separate:

* Scheduling rules.
* Scientific decision logic.
* User preferences.
* Recommendation generation.
* Data persistence.
* User interface.
* Analytics integration.

The architecture should be maintainable, testable, extensible, and suitable for future improvements.

Avoid unnecessary dependencies, paid APIs, or external AI services when deterministic logic can achieve the same result.

The system can feel intelligent without requiring an LLM.

14. Recommendation Engine

Investigate creating a recommendation engine that evaluates possible schedule adjustments against multiple considerations.

Potential evaluation criteria:

* Alignment with user goals.
* Muscle group training coverage.
* Recovery considerations.
* Training volume distribution.
* Upcoming workout conflicts.
* User availability.
* Exercise overlap.
* Schedule disruption.
* Historical adherence.
* User preferences.
* Confidence in available data.

Do not assign arbitrary numerical weights and present them as scientifically validated.

If a scoring system is appropriate, document its assumptions, rationale, limitations, and sensitivity to different inputs.

Consider whether transparent decision rules, constraint-based optimization, a hybrid system, or another architecture would be more reliable.

You have full freedom to select the most appropriate implementation.

When information is insufficient, the system should acknowledge uncertainty and avoid overly confident recommendations.

15. Edge Cases

Thoroughly consider and test situations including:

* Missing one workout.
* Missing multiple consecutive workouts.
* Missing an entire week.
* Missing the same workout repeatedly.
* Missing a workout before a rest day.
* Missing a workout before another training day.
* Completing workouts out of order.
* Performing only part of a workout.
* Changing training programs.
* Changing training frequency.
* Changing scheduling modes.
* Training on an unscheduled day.
* Completing an additional workout.
* Taking a vacation.
* Taking time off due to illness.
* Returning after a prolonged break.
* Experiencing excessive fatigue.
* Changing time zones.
* Crossing midnight during a workout.
* Editing historical workout entries.
* Using the application offline.
* Using multiple devices.
* Experiencing synchronization conflicts.
* Switching between the web and native applications.
* Having incomplete training or recovery data.

The system must remain predictable and safe under unusual circumstances.

16. Testing and Quality Assurance

Develop comprehensive automated tests for the scheduling engine and its integrations.

Create simulated user profiles representing:

* Beginners.
* Intermediate lifters.
* Advanced lifters.
* Strength-focused users.
* Hypertrophy-focused users.
* Users with unpredictable schedules.
* Users with strict weekly schedules.
* Users who frequently miss workouts.
* Users who train multiple consecutive days.
* Users with limited training availability.

Simulate training histories across several weeks and months.

Evaluate whether recommendations:

* Maintain reasonable training distribution.
* Respect recovery considerations.
* Avoid unnecessary schedule disruption.
* Preserve user preferences.
* Prevent duplicate workouts.
* Maintain accurate historical records.
* Handle missing information appropriately.
* Avoid accumulating an unrealistic backlog of missed workouts.

Test both normal and extreme scenarios.

Compare the proposed adaptive system against the existing scheduling system using identical simulated training histories.

Do not claim that simulated scheduling improvements prove superior real-world muscle growth. Clearly distinguish software validation from physiological outcome validation.

17. Privacy and Responsible Design

Only collect information that is necessary for useful training recommendations.

Respect existing privacy controls and permissions.

Do not introduce unnecessary collection of health-related information.

The application should not:

* Diagnose medical conditions.
* Claim to accurately measure physiological recovery without sufficient evidence.
* Guarantee muscle growth.
* Encourage compulsive training.
* Penalize users for taking rest days.
* Encourage users to train through injury or illness.

The system should promote sustainable, healthy training habits.

18. Creative Freedom

I do not want you to simply implement the literal features described above.

I want you to think like a combination of:

* An experienced exercise scientist.
* An evidence-based strength and hypertrophy coach.
* A senior software architect.
* A premium mobile application designer.
* A behavioral design specialist.
* A product strategist.
* A quality assurance engineer.

Identify opportunities I have not considered.

If you discover a better scheduling model, propose and implement it.

If the three scheduling modes are unnecessarily complicated, simplify them.

If the current workout architecture needs a carefully scoped improvement, explain why.

If a proposed feature is scientifically questionable, replace it with a better alternative.

If a simpler solution provides the same benefit, prioritize simplicity.

Make routine implementation decisions independently. Only request my input when a decision materially affects the product direction, existing user data, established design identity, or another significant owner-level decision.

19. Implementation Workflow

Proceed through the following phases:

Phase 1 — Existing System Audit

Understand the current architecture, identify the underlying issue, and document existing capabilities and limitations.

Phase 2 — Scientific Research

Review relevant literature and establish an evidence-based foundation for the scheduling system.

Phase 3 — Product and Architecture Design

Design the recommendation engine, scheduling behavior, data structures, and user experience.

Phase 4 — Implementation

Implement the complete functionality using maintainable, production-quality code.

Phase 5 — Integration

Integrate the feature with existing workout tracking, analytics, progression, history, settings, and supported platforms.

Phase 6 — Testing

Perform automated testing, scenario simulations, regression testing, and visual quality assurance.

Phase 7 — Refinement

Identify weaknesses in the implementation, improve the recommendation logic, simplify the experience, and resolve discovered issues.

Phase 8 — Final Review

Provide a complete explanation of the implementation, scientific reasoning, screenshots, test results, and remaining limitations.

Do not stop after producing a research report, mockup, or implementation plan. Deliver working functionality.

Respect existing repository instructions, active development branches, owner decisions, and deployment restrictions. Do not deploy or modify production user data without explicit authorization.

20. Final Deliverables

Provide:

1. A comprehensive audit of the previous scheduling system.
2. A scientific research report with citations.
3. An explanation of the selected scheduling architecture.
4. A fully implemented scheduling and recommendation engine.
5. A polished and integrated user interface.
6. Screenshots of the major user flows.
7. Automated tests and results.
8. Simulated training schedule comparisons.
9. Documentation of scientific assumptions and limitations.
10. A summary of files changed.
11. A regression testing report.
12. Any unresolved owner decisions.
13. Known limitations and future improvement opportunities.
14. Clear instructions for testing the feature personally.

21. Definition of Success

The feature is successful when:

* Users can easily complete missed workouts.
* Users can maintain fixed or flexible training schedules.
* Rescheduling does not corrupt workout history.
* Recommendations are scientifically defensible.
* Recovery and fatigue are appropriately considered.
* Repeatedly neglected muscle groups can be identified.
* Users remain in control of their programs.
* Beginners can use the system without understanding exercise science.
* Advanced users can inspect and customize the scheduling behavior.
* The system works consistently across supported platforms.
* The experience feels premium, intuitive, and genuinely useful.

Above all, Element 26 should help users achieve the best sustainable training outcomes possible through evidence-based programming, intelligent adaptation, appropriate recovery, and long-term consistency.

The user’s life should not have to adapt to their training application. Their training application should intelligently adapt to their life.

Do not settle for a basic missed-workout rescheduling feature if you can create something substantially more valuable, scientifically grounded, and intuitive.
