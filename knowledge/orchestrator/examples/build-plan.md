# Example: wave plan for "add a Bill Radar reminder banner"

| Wave | Expert | Input | Output |
| --- | --- | --- | --- |
| 1 | budget-logic-engineer (Penny) | request | `radar` rules + tests in tuck-core |
| 1 | ux-designer-apple-hig (Wren) | request | banner flow and copy |
| 2 | ui-designer-apple-liquid-glass (Sable) | Wren's flow | CSS for `.radar-banner` |
| 2 | copy-editor (Hazel) | Wren's copy | final wording |
| 3 | qa-engineer (Quinn) | all of the above | tests + 390 px screenshot |
| 3 | security-engineer (Ines) | diff | review (no auth changes: quick pass) |

Wave 1 runs in parallel; wave 2 needs Wren's flow; wave 3 reviews everything.
