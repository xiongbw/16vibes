# 16Vibes

16Vibes describes how a person worked with a coding assistant during a selected period.

## Language

**Session**:
A conversation that can span several **goals** or contain only part of one.
_Avoid_: Goal, task

**Main session transcript**:
The saved conversation between the user and the primary assistant, including any tool activity and generated context recorded alongside their messages.
_Avoid_: Prompt history, list of user choices

**Source observation**:
A recorded fragment of activity, together with what is known about its origin and relation to other activity. Several **source observations** can describe a single **behavior event**.
_Avoid_: User choice, vote

**Goal**:
An independently deliverable outcome the user wants. A **goal** can span several **sessions**.
_Avoid_: Session, step

**Step**:
A piece of work that advances a **goal**.
_Avoid_: Independent goal

**Behavior event**:
One observable user choice relevant to a particular axis. A single message can express several choices, and several messages can express the same choice.
_Avoid_: Log entry, message, tool call

**Substantive execution**:
Work that directly carries out the requested **goal** or a trial to choose a direction. Preliminary inspection alone does not qualify.
_Avoid_: First tool request, first file write

**Handoff**:
A point at which the assistant explicitly presents a concrete result for the user to review. The user need not respond.
_Avoid_: Tool approval, pause, retry
