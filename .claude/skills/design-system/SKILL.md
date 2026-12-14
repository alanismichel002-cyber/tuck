---
name: design-system
description: Tuck's look and feel - colours, type, components, spacing, voice and accessibility rules, in an Apple-inspired soft glass style. Use for any UI or copy change.
---

# Tuck design system

- **Colours** (tokens in `public/styles.css`): plum `#8C2155` (primary), pink `#F28CB5`, pink-soft `#FBD9E6`, ground `#FFF3F6` (page), ink `#2B1620` (text), muted `#6E4F5E`, accent `#D63A7F`.
- **Type:** Fraunces (headings, numbers), DM Sans (everything else). Big number: Fraunces 48-64 px.
- **Components:** `.card` (white, 28 px radius, soft plum shadow), `.glass` (translucent white with blur, only over solid colour), pill buttons `.btn-plum` / `.btn-pink` / `.btn-ghost`, `.field` forms, `.msg` notices, `.bar` progress.
- **Spacing:** 8 px grid; 24 px page gutter, 16 px on phones.
- **Accessibility:** AA contrast; 44 px touch targets; visible focus ring; labels on every input; `prefers-reduced-motion` respected.
- **Voice:** warm, short, no guilt. "You're $40 short before payday" not "You overspent".
