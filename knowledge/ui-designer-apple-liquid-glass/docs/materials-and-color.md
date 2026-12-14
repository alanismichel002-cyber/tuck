# Materials, colour and contrast

Source: https://developer.apple.com/design/human-interface-guidelines/materials ; https://developer.apple.com/design/human-interface-guidelines/color ; https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum
Notes written: 2026-12-14

- Apple's materials (translucent, blurred layers) separate foreground controls from content; keep text legible by placing it on enough opacity and using vibrant (high-contrast) text colours.
- Use colour consistently: one tint for interactive elements (Tuck: plum), and do not rely on colour alone to convey meaning.
- WCAG 2.2 AA: 4.5:1 contrast for normal text, 3:1 for large text (24 px, or 18.66 px bold) and UI components.
- Tuck plum #8C2155 on ground #FFF3F6 is about 7.9:1; muted #6E4F5E on white is about 7.1:1 (checked with the WCAG formula). Pink #F28CB5 is decoration only, never text on white.
- Respect `prefers-reduced-transparency` and `prefers-reduced-motion`.
