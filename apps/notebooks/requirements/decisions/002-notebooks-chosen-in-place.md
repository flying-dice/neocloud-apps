---
type: decision
decided_on: 2026-12-20
---

# Notebooks are chosen in place

The notebooks are the first group of the places, each with its count; the open one carries a checkmark, and choosing
another switches to it where it is. The group below takes the open notebook's name and holds its library, and the tags
follow. There is no screen of notebooks above the places.

## Rationale

| Option | For | Against | Verdict |
| --- | --- | --- | --- |
| Notebooks as a screen above the places (Notebooks › Launch Plan › All Notes › note) | Mail's and Files' depth; room for many notebooks | Four levels on iPhone for the common case; the notebook is a level the person rarely changes | Reasoned only |
| A notebook picker in the bar's title | One line | A title menu isn't in the shell or the style guide (rule 1: a small title) | Reasoned only |
| **The notebooks as a group of the places, the open one checked** | Three levels, as Notes; the open notebook and every count visible at once; Settings' choice lists show the checkmark is a choice, not a place (**Measured**, Settings › Apps › Contacts › Sort Order, iOS 18.6) | A person with dozens of notebooks scrolls past them to reach the tags | **Built** |

On iPhone the places stay on top after a change, showing the new notebook's library and tags; on iPad All Notes of the
new notebook opens beside them. New Notebook is in the places' ⋯ menu; a notebook is deleted by swiping its row or from
its context menu, after a question.

## Related

- Story: [Manage notebooks](../stories/013-manage-notebooks.md)
- Decision: [Notebooks is laid out as iOS 18 Notes](001-laid-out-as-notes.md)
- Design: [Notebooks](../designs/001-notebooks.md)
