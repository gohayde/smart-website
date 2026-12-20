# Course design rules (Zera Studio, design lessons only)

Status: v0. Built from lessons 02, 03, 08, 09 so far. Modules 03.05, 04 and 05 are still being added.
Source transcripts: C:\Hadi\Zera-Notes\transcripts (private, not in this repo).

## 1. Premium is execution, not tools
- Premium comes from white space, type, hierarchy, imagery and small interactions, done on purpose.
- Clients pay for perception, trust and clarity. Spacing, type and imagery decide how valuable the business looks.
- Master a few simple patterns: hero, repeated content blocks, smooth transitions, a final call to action.

## 2. Story flow
- The page is a story, not random sections: identity, then proof, then experience, then action.
- Every section has one job that moves the visitor one step closer. No job means cut it.

## 3. Structure and sections
- Build from a few reusable modules and repeat them: split layout (label, headline, short copy, button on one side, big visual on the other), card row, column list, dark attention panel.
- Hero recipe: headline, one supporting sentence, one action, strong visual, generous space.
- Repeat the same layout across topics; change the subject and colors, not the structure. Vary slightly (for example alternate button styles) so it is not dead identical.
- Consistent padding between halves. Nothing cramped.
- Small tags or signposts above headlines are fine in moderation (Hallmark flags one above every heading).

## 4. Hierarchy
- Three levels: primary big and bold, secondary medium, tertiary small and light. Use few sizes.
- Size, contrast, weight and spacing set the reading order: first, second, third.
- Space around big items so each reads as its own item. Empty space is a design tool.
- Same size and color for everything makes it look amateur.
- Numbered or labeled navigation and headings inside blocks follow the same levels (heading bigger and bolder than its list).

## 5. Motion
- Simple moves layered with intent: fades, slides, delays. No spinning logos or bouncing buttons.
- Sequence: largest element first (headline), then supporting text, then image, then small details. Small stagger delays between them.
- Same motion pattern in every section builds rhythm. Repetition with slight variation feels professional.
- A preloader or intro sequence sets mood only if it is intentional and short.
- Motion as orientation: progress indicator, active section marker.
- Respect prefers-reduced-motion. Light on phones.

## 6. Micro-interactions
- Hover: slow zoom on images, clear hover states on buttons and links. Press and sent feedback on forms.
- Subtle and consistent. Many small moments, not one big effect.

## 7. Build with AI (modules 08, 09)
- Be specific. If the AI edits the wrong section, the prompt was not specific enough: name the section by its heading, say what is wrong, and what you want.
- Describe depth and layering in words (this text behind the statue, that text in front).
- Point to an existing section that already behaves right and say "do exactly this".
- Run several small fixes in parallel on different sections, then check each in the browser.
- Always check against the viewport: nothing taller than the screen unless it is meant to scroll.
- Layer order: structure, motion, interactions, polish. Review in the browser after every prompt.
- Final polish pass is its own step.

## 8. Finding and judging inspiration (lesson 04.01)
- Scan fast, save few. Keep a small library of strong references, not dozens. Why: a curated library trains taste; endless scrolling wastes hours.
- Save a layout only if you can think "I can build that", not just "that looks cool". Reject cluttered, templated, mismatched-font, cramped sites, and fun-but-chaotic ones with no clear call to action.
- Good signs: generous margins, clear alignment, a 3-level hierarchy (heading, body, image), strong contrast, big panels of colour, a premium serif or a calm sans, smooth scroll.
- Use a reference's structure, never its code or content. Saving a page's HTML for the AI to read is fine for study only; write your own.

## 9. Breaking a reference into parts (lesson 04.02)
Name every part, in order, with its job:
- Header (logo, 3 links, one small link) stays put. Hero = one headline, one sub line, one call to action over full-width image or video.
- Spacer / padding = breathing room between sections. Divider = thin line that marks a change.
- Intro = heading + paragraph + button, centred. Grid = equal cards (image on top, title, subtitle), 3 or 4 columns, a button under it.
- Visual break = a full-width image or video with no text, to rest the eye. Two-column = text one side, image the other (can be 25/75).
- Build each repeated section as one reusable card or component, then repeat it. Why: repetition is what makes a complex-looking site simple to build and consistent.
- Language the AI understands: row, column, grid, card, hover state, divider, hero, parallax, reveal. Use the exact word.

## 10. Reading the motion (lesson 04.03)
- Page load: logo first, then headline, then sub line, with a beat between each. This is "intentional motion".
- Scroll drives the motion (scale, slide, fade) and it must reverse cleanly when scrolling up.
- Scroll cues anchor in place, slide up, then fade once their job is done. Colours change by slow fade, not by snapping, so one section flows into the next.
- Text arrives line by line with about a quarter second between lines; the active line is dark, the rest grey. Reveal order: headline, text, image, details.
- Small shifts (20 px) are enough to orient. Do not move everything at once.

## 11. Turning references into a build plan (lesson 04.04)
- Pull only what serves the story from each reference (for example: full-screen video hero with one button; intro collage; three-card grid; two-column value section; strong final call to action). Cut sliders, extra videos, and repeated sections. Why: knowing what to ignore is the skill.
- Page flow = hook, introduce, offer, explain, invite. Hero: short line + one button. Intro: one sentence about who you are, with a few photos overlapping the text a little. Offer: three cards with picture, title, short text, and a dark overlay if the photo is busy. Values: bold statement left, image right. Ending: one call to action.
- Use static grids, not auto-playing sliders. Keep image sizes consistent.

## 12. Prompting the AI (lessons 05.02 to 05.04)
- Prompt like you talk to a designer. Name the section, its role, the pattern (split screen, grid, card), the responsive behaviour (3 columns on desktop, 1 on phone) and the scroll behaviour (parallax, reveal).
- Describe the motion in four ideas: something starts hidden, becomes visible, moves, reacts. Never say "add cool animations". Then add the feel ("smooth, slightly slower, nothing sharp or sudden"), then stagger, then hover.
- Fixing: **diagnose before prompting.** Look first; write down what is wrong (spacing, hierarchy, alignment, buttons, clutter, cheap feel). Then give the AI the problem, the change you want, and the limit ("keep the same content and style, change only the look of this section"). One category at a time: layout, animation, interaction, visual polish.
- The first output is a draft. Expect to iterate. If a change breaks things, undo it and narrow the instruction ("do not modify anything else").

## 13. Micro-interactions (lesson 03.05)
- Hover on every clickable thing, and always the same family of feedback: a glow, an underline that grows, an arrow that rotates. Menu links fade in with a small upward move.
- Plus icons rotate to minus when an item opens. Form fields thicken their line and lift the label on focus. Cards zoom or glow a little.
- Parallax should be almost invisible. Consistent feedback across all pages is what makes the site feel alive.

## 14. Visuals and polish (lessons 09.02 and 09.04)
- Images must never look cheap. Remove backgrounds cleanly (check dark areas of a subject are not eaten), keep the subject's real edges, and let a big image run into the section above for one unified feel.
- Small details earn the "expensive" feel: a custom scroll progress bar, engraved or embedded buttons, matched shadows.
- Polish loop: scroll the whole page top to bottom, note each break, fix one at a time. Typical breaks: overlapping images, snapping on scroll, sections that scroll the wrong way, footer height.
