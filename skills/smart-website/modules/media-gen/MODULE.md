---
name: media-gen
description: Generate a full batch of mega-detailed, pixel-perfect JSON image- and video-generation prompts for every piece of imagery/footage a project currently needs (hero, section photography, cards, background videos, icons-replaced-by-photos, etc.), each scoped to the project's own brand (colors, fonts, tone, photography style from DESIGN.md/CONTEXT.md), each saved as its own standalone prompt file with an explicit save path and inline generate-save-verify handoff instructions for an external image/video-generation agent to execute with zero follow-up wiring. Use when the user wants to batch-generate image or video prompts for multiple sections/assets at once, says "give me prompts to generate images/video for everything", "media gen", "generate a video for this section", or wants JSON prompts handed to an image/video-gen agent that will save outputs to specific paths.
---

# Media Gen

> **Where this fits:** part of `/smart-website`. Phases 5 and 6: writes the image prompts for `design-mocks` and for replacing reference photos in `reference-clone`. Codex runs them through the council handoff on Hadi's PC.

Produce a batch of ready-to-run, mega-detailed generation prompts — **one standalone file per image or video asset needed** — so an external image/video-generation agent can generate, save, and consider itself fully wired in, with zero further clarification and zero separate "now go wire it into the code" step. This skill is the batch/project-wide sibling of `design-prompting` (which scopes to one target/section at a time with heavier structural-reference handling). Use `media-gen` when the ask is "generate prompts for everything we still need," not just one section.

This skill produces prompts only. It never calls an image- or video-generation tool itself and never fabricates that media was created — it hands off a prompt package for the user's own image/video-gen agent/tool to execute.

Prompts come in two kinds, chosen per-asset based on what the slot actually needs:

- **Image prompt** — a single static frame (Step 4).
- **Video prompt** — motion footage: a background/b-roll clip, a looping hero video, an animated sequence (Step 4.5). Use this whenever the target slot is a `<video>` element, an existing project video is being replaced/regenerated, or the user explicitly asks for "a video" / "an animated video" / "footage."

This skill's contract holds identically across every project it's run in — the output convention (per-asset files, embedded wiring), the professional-photography quality bar, and the grounding discipline below are not specific to any one client site.

**Workflow mode (inside `/smart-website` phases 5 and 6):** skip Steps 1 and 1.5's drop-folder and confirmation stops when onboarding already supplied photos or the slots are mock slots; use those directly and list any open choice at the phase gate. Skip the end-of-batch Gotcha question; the workflow's close step handles lessons.

**Workflow mode (inside `client-website-workflow` phases 5 and 6):** skip Steps 1 and 1.5's drop-folder and confirmation stops when onboarding already supplied photos or the slots are mock slots; use those directly and list any open choice at the phase gate. Skip the end-of-batch Gotcha question; the workflow's close step handles lessons.

## Step 1 — Scan for gaps and open a request folder

This skill's normal entry point is `setup-website-project`'s C1 Media stage, run after content is finalized (B4), when it's time to replace placeholder/stock imagery with real, on-brand media. It runs as an agent scanning the live, built site.

1. Read `DESIGN.md`, `CONTEXT.md`, and `docs/CONTENT.json`/`docs/CONTENT.md` if present — these define brand (colors, fonts, tone) and the approved section list/content.
2. Run the mechanical inventory scan instead of manually walking the filesystem and grepping component-by-component:
   ```bash
   node <skill-base-dir>/scripts/scan-media-inventory.mjs --root <project-root>
   ```
   This detects the project's actual asset folder convention, inventories every real image/video already on disk, greps the codebase for asset-path string literals actually referenced in components, and reports which referenced paths have no matching file on disk (`referencedButMissingFromDisk`). It does not judge design intent — it only reports filesystem-vs-code facts.
3. Walk the built components (e.g. `src/components/`, `app/`) for the judgment call the script can't make: identify every place currently using an icon, colored div, or placeholder in a spot that a real photo/image *should* occupy per the brand register (image-led sections: hero, services, process, team, location, testimonials with photos, etc.), even where no path is referenced yet in code.
4. Cross-reference the script's `referencedButMissingFromDisk` list with what's actually needed per DESIGN.md's brand register — don't request an image for a slot that already has real, approved imagery per the script's inventory.
5. **Create a flat request folder** (default `media-requests/`, or an existing established convention if the project already has one) and write one short `REQUESTS.md` inside it listing every needed slot: `<slot id> — <section/component> — what kind of real photo is needed (subject, setting, angle if it matters) — where it will be used`. This is a flat folder, not per-slot subfolders — the user will drop real photos into it directly, sometimes named descriptively, sometimes not; do not require or depend on filenames matching slot names, since that naming discipline isn't reliable in practice.
6. Present the request list to the user via `AskUserQuestion` (confirm the list is complete/correct) and then stop — tell them exactly where the request folder is and that you're waiting for them to drop real source photos into it (Google Maps listing photos, Instagram posts, client-supplied images, screenshots — whatever real material they have) and say when they're done. Do not proceed to Step 1.5 until the user confirms they've dropped what they have.

## Step 1.5 — Match dropped photos to slots (content-based, not filename-based)

Once the user confirms the drop is done:

1. Read every image actually sitting in the request folder — look at each one's real visual content (what's the subject, setting, framing) rather than trusting its filename, since the user may or may not have named files descriptively.
2. Propose a match for each dropped photo against the open request list from Step 1 (e.g. "this looks like an exterior storefront shot at golden hour — proposing this for the `hero-exterior` slot"). If a dropped photo doesn't clearly fit any open request, say so rather than forcing a match.
3. If multiple dropped photos are plausible candidates for the same slot, list all of them and let the user choose rather than silently picking one.
4. Present the full proposed match list to the user via `AskUserQuestion` before doing any per-image analysis or prompt-writing — fixing a wrong match here is cheap; discovering it after writing a detailed prompt against the wrong photo is not. Wait for the user to confirm or correct the matches before moving to Step 2.
5. Any request slot with no matching dropped photo stays open — note it and continue with what was matched; don't block the whole batch on one missing slot unless the user wants to wait.

## Step 2 — Load the brand source

Same rule as `design-prompting`: read the project's own brand truth, never invent it.

1. `DESIGN.md` first — palette, typography, tone, photography/imagery style if documented.
2. `CONTEXT.md` — `## Project`, `## Design System`, truthfulness/do-not-invent rules.
3. Fallback: `tailwind.config.*`, `globals.css` / `:root` variables.

If no brand source exists, stop and tell the workflow to finish phase 3 (`PRODUCT.md`, `DESIGN.md`) first — do not guess a palette from scratch.

Carry forward any content-truthfulness rules verbatim (e.g. "do not invent film brands," "do not show exact review counts," "no competitor branding") — they apply to generated imagery too (no fake logos, no invented certifications visible in a generated photo, no fabricated branch signage text that isn't real).

## Step 2.5 — Lock every prompt to the project's own real photography/architecture (mandatory)

A prompt that only cites a palette and a vague "photography style" description reliably produces generic stock-photo output — a nice-looking scene that does not resemble the actual physical place, product, or product line it's supposed to represent. This step exists to prevent that failure mode, which has happened before (a "premium detailing studio" render that looked nothing like the real workshop, a phone-mockup stock photo standing in for a process step).

Before writing any prompt:

1. **Use the confirmed match from Step 1.5 as ground truth for this specific image.** The dropped photo the user confirmed for this slot (from the request folder) is the real, camera-shot source — this replaces the older approach of scanning the whole project for pre-existing source material, since the request-folder flow (Step 1) is now how real source photos actually enter the project. If a video source is also present elsewhere in the project (e.g. `public/images/`, `docs/instagram-source/`) and relevant to this slot, it can supplement the confirmed photo match, but the confirmed match is the primary ground truth for this image.
2. **For any video source, actually extract and look at real frames before writing anything — never infer what a clip shows from its filename, duration, or a single assumed timestamp.** Run the mechanical extraction script instead of hand-typing individual `ffmpeg`/`ffprobe` calls:
   ```bash
   node <skill-base-dir>/scripts/extract-frames.mjs --clip <path-to-clip> --out <preview-folder> --interval 5
   ```
   This checks `ffmpeg`/`ffprobe` are on PATH (exits with a clear error if missing — ask the user to install it rather than falling back to guessing), gets the clip's real duration via `ffprobe`, and pulls evenly-spaced preview frames across the FULL duration (not just one frame at 0:01) so fast motion, cuts, or hands passing through frame aren't mistaken for the clip's general content. It reports the saved frame paths as JSON.
   - Read each extracted frame with the available image-reading tool and genuinely look at it before describing the clip in any prompt — the script only extracts frames, it does not interpret them. A clip's filename or a single early frame is not enough evidence — a clip that looks like a wide establishing shot at 0:01 may turn out to be 100% close-up hands-on footage with no usable wide moment anywhere in it (this exact mistake has happened before: a hero-video prompt assumed a wide "car in bay" shot existed in a source clip that was actually entirely close-up polishing footage, which produced a prompt vague enough that the video-gen agent guessed the wrong composition).
   - If multiple clips are candidates for the same slot, run the script and review frames from each candidate before picking the strongest one — don't rely on a prior batch's pick without re-verifying it still holds, since more source footage may have been added since.
   - Delete or clearly mark scratch preview frames as temporary once the real content has been identified and described in the prompt — they are a research aid, not a deliverable, unless the user is also assembling a references folder for the generation agent (see Step 5.5).
3. **Extract concrete, physical, verifiable facts from at least one real asset** that overlaps with what the new image needs to depict — the specific architecture, fixtures, materials, signage, color of surfaces, recurring props, the real service/action being performed, real product/vehicle/subject identity. Name them literally (e.g. "a suspended hexagonal LED honeycomb ceiling panel," not "nice overhead lighting"; "light grey polished concrete floor," not "clean floor"). For video sources, base this on the frames you actually extracted and read in step 2, not on assumption.
4. **Write a locked-reference block once per batch** (not per image) listing these extracted facts, and require every image in the batch to match it identically — same building, same subject identity, same day, same lens/scene continuity — unless the new image is deliberately a different real location (in which case pull a separate locked-reference block from footage of that location).
5. If the project has no relevant existing real photography to ground a given image (e.g. a genuinely new product line with no prior shoot), say so explicitly in that prompt's `brand_source` field rather than silently inventing a generic scene — and flag it to the user as a gap that ideally should be shot for real rather than generated.
6. If a real source clip turns out to have **no frame anywhere in it** that matches what the target slot needs (e.g. it needs a wide establishing shot but the source is 100% close-up footage), say so explicitly in the prompt rather than writing vague composition language and hoping the gen agent fills the gap sensibly — state plainly that the target composition must be *constructed* from the real subject/location identity rather than cropped/stabilized from existing footage, and make every composition-defining field (especially `composition`/`motion` for video) a hard, unambiguous instruction rather than a soft suggestion with multiple acceptable options. A composition field phrased as "left or right, whichever fits" is not a constraint — it is a coin flip the gen agent will resolve however it likes, and has produced wrong results before.

This locked-reference block is written once per batch and copied verbatim into every individual per-asset file's `locked_reference` section (see Step 4) — every file must carry it, not just reference it by pointer, since each file stands alone.

### Step 2.6 — The reconstruction directive: ground truth vs. professional rebuild (mandatory)

This is the step that separates a prompt that produces a professional 4K website photo from one that produces a slightly-graded phone screenshot. **Grounding in real source material (Step 2.5) is not the same as preserving the real source material's photographic quality.** A raw Instagram/social clip or casual phone photo is very often blurry, poorly and unevenly lit, cluttered, low-resolution, compressed, and amateurishly framed — and a prompt that tells the image-gen agent to merely "restyle" or "color-grade" that frame will faithfully reproduce all of those defects at a new color temperature. That is not what "professional 4K website photography" means, and it is the single most common way this skill's output disappoints in practice.

**Diagnose this specific photo's actual defects before writing anything — never apply a boilerplate "make it look expensive" instruction.** Look at the actual dropped image and name what's genuinely wrong with it concretely (e.g. "shot at a 15-degree tilt, needs leveling," "harsh single overhead fluorescent creating a hard shadow across the left third of the subject," "background is cluttered with a visible trash bin and cardboard boxes," "underexposed, subject is muddy/dark") rather than a generic "improve lighting and composition" note. The `reconstruction_directive.fully_rebuild` list below must reflect this specific photo's real problems, not a copy-pasted template repeated across every asset in the batch — two different dropped photos with two different actual defects should produce two visibly different `fully_rebuild` lists.

For every asset, explicitly split what must be preserved from what must be professionally rebuilt:

- **Keep true (ground truth — never fabricate):** subject identity (the real product/vehicle/person-role/service action), the real environment's defining architecture/materials/fixtures, real brand colors and any signage text that's supposed to be legible, the general real-world category of action being depicted. These come from the source asset and from `DESIGN.md`/`CONTEXT.md` — never invent replacements for them.
- **Fully rebuild as professional photography (do not preserve from source):** lighting setup and quality (replace harsh/mixed/dim real-world lighting with a described studio-grade or professionally-lit editorial setup — e.g. large soft key light + subtle rim/fill, controlled specular highlights, no blown highlights or muddy shadows), lens/focus quality (crisp, intentional depth of field — not incidental phone-camera blur or motion blur), composition/framing (deliberate, professional framing — not an accidental crop or awkward angle just because that's what the source happened to capture), resolution/sharpness (explicit 4K-equivalent target, not upscaled low-res source), clutter (remove background mess, stray objects, and distractions not central to the subject), finish (clean, filmic, editorial/commercial-grade — not compressed, noisy, or artifact-laden).

Every prompt in Step 4/4.5 must carry an explicit `reconstruction_directive` object naming both lists concretely for that specific asset — not a generic restatement of this paragraph. Also add an explicit negative constraint that the output must read as premium editorial/commercial photography or cinematography, not as a graded Instagram/social-media grab, phone-shot footage, or influencer-style content.

## Step 3 — Confirm the resolution/quality bar

Default quality bar for every image asset unless the project's own `DESIGN.md` specifies otherwise: professional commercial/editorial photography quality, tack-sharp focus on the subject, clean intentional studio-grade or natural-but-controlled lighting, minimum 4K-equivalent long-edge resolution (state the literal pixel target per aspect ratio in `output_notes`, e.g. 3840px long edge for 16:9, or the project's own established minimums if already documented), no visible compression artifacts, no watermark/UI chrome, no stock-photo blandness — it must look like it was shot for that specific business by a paid commercial photographer, not pulled from a stock library or an Instagram feed.

State this bar once in the batch's shared locked-reference block (Step 2.5) so every per-asset file inherits it explicitly, and repeat the concrete resolution number in each file's own `output_notes` field so no single file is ambiguous on its own.

If the project's imagery needs are mixed (e.g. some slots want photoreal, others illustration, or asset types beyond what's already inventoried), use `AskUserQuestion` to confirm style/type per group rather than assuming photoreal for everything.

## Step 4 — Generate one JSON prompt per image, one at a time with approval between each

**Workflow mode exception:** inside `/smart-website` phases 5 and 6, write all prompt files for the phase in one batch (one file per asset, one shared brand brief), use the mock's destination path when no asset inventory exists yet, and review the batch at the phase's existing gate instead of stopping per image.

**Workflow mode exception:** inside `client-website-workflow` phases 5 and 6, write all prompt files for the phase in one batch (one file per asset, one shared brand brief), use the mock's destination path when no asset inventory exists yet, and review the batch at the phase's existing gate instead of stopping per image.

**This is a sequential, one-image-at-a-time loop, not a batch dump.** For each confirmed match from Step 1.5, in order: analyze that one photo (Step 2.6's diagnosis), write its JSON prompt, present it to the user, and explicitly wait for their approval/feedback before starting the next image. Do not generate all prompts in the batch and present them together — a wrong diagnosis or a missed defect on image 1 shouldn't propagate silently through images 2-10 before anyone catches it. If the user gives feedback on one image (wrong diagnosis, missed defect, wrong crop), revise that one prompt and re-confirm before moving on — don't fold the correction into later images without applying it to the one just discussed.

For the current item, output one JSON object using this shape:

```json
{
  "id": "short-kebab-slug, e.g. 'services-window-tinting'",
  "target": "what this image is for, e.g. 'Services section card — Window Tinting'",
  "save_path": "exact relative path the image-gen agent should save the output to, e.g. 'public/images/services/window-tinting.jpg' — must be the literal path the codebase already references (per Step 1.4), so no code change is ever required after the file lands",
  "brand_source": "path(s) brand values were read from, PLUS the real photo/video asset(s) this prompt is grounded in (e.g. 'public/images/hero.mp4, docs/instagram-source/clip-04.mp4') — or an explicit note if no grounding asset exists",
  "reconstruction_directive": {
    "keep_true": ["explicit list of facts from the real source that must not be fabricated or replaced, e.g. 'the real car's color and body style', 'the real bay's concrete floor and LED rig'"],
    "fully_rebuild": ["explicit list of photographic qualities to professionally rebuild rather than preserve from source, e.g. 'replace uneven phone-camera lighting with a soft studio key + rim light setup', 'remove background clutter visible in the source frame', 'render at clean 4K sharpness, no motion blur or compression artifacts']
  },
  "palette": {
    "dominant_tone": "description matching DESIGN.md's photography/lighting language if documented, else inferred from palette + visual_tone",
    "accent_presence": "how/where the brand accent color should appear in-frame if at all, e.g. 'a yellow detailing cloth in frame' — never force a brand color into a photo unnaturally"
  },
  "subject": "precise physical description of what's in frame — the real-world object/scene, not a category label (e.g. 'gloved hands applying ceramic coating to a black car hood with a yellow applicator pad' beats 'car detailing')",
  "composition": "professional, deliberate framing/angle/crop ratio/depth of field — not the incidental crop the raw source happened to have",
  "lighting": "the professional lighting setup to construct (per Step 2.6's fully_rebuild list), described concretely (rig type, direction, quality), consistent with the brand's established photography style across the batch",
  "style": "photoreal / stylized / illustration — state explicitly; default is premium editorial/commercial photoreal, plus texture/grain/finish notes",
  "must_have_elements": ["explicit list of real content that must appear"],
  "do_not_invent_rules": ["explicit list of things not to fabricate — competitor logos, fake certifications, fake signage text, invented brand names, license plates, recognizable faces/bystanders unless anonymized or generic"],
  "negative_direction": ["explicit list of what to avoid — wrong palette, generic stock-photo look, social-media/influencer look, clutter, motion blur, low resolution, compression artifacts, mismatched lighting from other assets in the same batch"],
  "aspect_ratio": "e.g. '4:5', '16:9', '1:1' — matched to where it will actually render in the layout",
  "output_notes": "explicit minimum resolution (e.g. 'min. 3840x2160, 4K-equivalent long edge'), format (jpg/png/webp), and that this is a single standalone image, not a composite sheet"
}
```

Keep every field specific to that one image — vague adjectives ("nice", "professional", "high quality") are not acceptable on their own; describe the physical scene and the lighting/lens/finish precisely enough that two different image models would produce visually similar, genuinely professional-grade results.

Ensure **cross-image consistency** within the batch: if 5 images are meant to sit side-by-side in one section (e.g. a services strip), their `lighting`, `dominant_tone`, and `style` fields must describe the same visual world, not 5 independent moods.

## Step 4.5 — Generate one JSON prompt per video

For video/footage targets, output one JSON object using this shape instead — it carries everything Step 4's image schema does, plus motion-specific fields. Apply Step 2.5's grounding rule and Step 2.6's reconstruction directive with the same rigor: mine the project's own real footage for the exact rig, floor, walls, props, subject identity, and real action before writing a single field, then explicitly separate what stays true from what gets professionally rebuilt (motion stabilization, lighting, resolution, framing).

```json
{
  "id": "short-kebab-slug, e.g. 'storefront-loop'",
  "target": "what this video is for, e.g. 'Hero section background video — replaces the static image slideshow'",
  "save_path": "exact relative path the video-gen agent should save the output to, e.g. 'public/images/hero.mp4' — must be the literal path the codebase already references (per Step 1.4)",
  "brand_source": "path(s) brand values were read from, PLUS the real footage this prompt is grounded in — name the exact clip(s) and timestamp ranges used as reference, or an explicit note if no grounding footage exists",
  "reconstruction_directive": {
    "keep_true": ["explicit list of real facts to preserve — real subject identity, real location/rig, the real action/motion category being performed"],
    "fully_rebuild": ["explicit list of qualities to professionally rebuild — e.g. 'replace handheld camera shake with a locked-off or smooth gimbal move', 'correct uneven/harsh source lighting to a controlled cinematic setup', 'render at clean 4K, no compression artifacts or motion blur beyond what's intentionally specified']"]
  },
  "palette": {
    "dominant_tone": "description matching DESIGN.md's photography/lighting language, grounded in the real reference footage's actual subject/color but rebuilt to a clean professional grade",
    "accent_presence": "how/where the brand accent color should appear in-frame if at all — never forced"
  },
  "subject": "precise physical description of what's in frame and what it does over the duration of the clip — the real-world scene and its motion, not a category label (e.g. 'a dark gloss sedan sitting parked and static under a hexagonal LED rig while a technician's gloved hand passes an applicator pad across the hood in the foreground' beats 'car detailing video')",
  "motion": "exactly what moves, in what direction, at what pace, over the clip's duration — camera motion (static/locked-off, slow push-in, slow pan, smooth gimbal drift) AND subject motion, described beat-by-beat if the clip has more than one moment (e.g. '0:00-0:02 static wide, car parked and still; 0:02-0:04 technician's hand enters frame from the right and begins a slow wipe'); a clip with the wrong, absent, or merely-copied-from-a-shaky-source motion spec is the single most common video-prompt failure",
  "camera": "lens feel, framing, angle, and whether the camera itself moves or is locked off — a professionally deliberate camera language (not incidental handheld drift just because the source was shot on a phone), while keeping the same real subject/location as the source",
  "duration_seconds": "target clip length as a number, matched to how it will be used (e.g. 4-6s for a seamlessly loopable background clip, longer for a one-shot narrative beat)",
  "loop_behavior": "how the clip should behave when looped in an autoplay/loop <video> tag — e.g. 'first and last frame must match closely enough to loop without a visible jump-cut' or 'not intended to loop, will be trimmed/cross-faded in code'",
  "lighting": "the professional lighting setup to construct (per the fully_rebuild list), stated with the same literalness as Step 2.6 requires (name the actual rig/direction/quality, not 'nice lighting')",
  "style": "photoreal video, premium commercial/editorial cinematography by default — state frame rate feel, grain, stabilization quality, any compression/finish notes",
  "must_have_elements": ["explicit list of real content that must appear and remain visible/consistent for the full duration"],
  "do_not_invent_rules": ["explicit list of things not to fabricate — competitor logos, fake certifications, fake signage text, invented brand names, license plates, recognizable faces/bystanders unless anonymized/generic, camera shake or cuts not specified"],
  "negative_direction": ["explicit list of what to avoid — wrong palette, generic stock-footage look, social-media/influencer look, subject drifting out of frame or changing vertical position erratically, mismatched lighting from other assets in the same batch, jarring loop point, visible compression artifacts, low resolution"],
  "aspect_ratio": "e.g. '16:9', '9:16', '1:1' — matched to where it will actually render in the layout",
  "output_notes": "explicit minimum resolution/frame-rate (e.g. 'min. 1920x1080, 4K-equivalent grade, 24-30fps'), format (mp4/webm), whether audio is needed (background <video> loops are almost always muted/no-audio), and that this is a single standalone clip, not a multi-scene montage unless the beats above explicitly call for scene changes"
}
```

If this video prompt is **replacing an existing clip because of a specific observed defect** (wrong framing, subject moving out of frame, low quality, wrong content entirely), state the defect explicitly in the file's intro and make sure `motion`/`negative_direction`/`reconstruction_directive` directly correct it — don't just re-describe a generic version of the old prompt.

## Step 5 — Save each prompt as its own standalone file (mandatory — never bundle the batch into one shared doc)

**Every image gets its own file. Every video gets its own file.** This is the skill's standing output contract for every project — do not fall back to writing one combined markdown doc with N JSON blocks inside it, even if that's more convenient to write in one pass. A shared doc makes it easy for a downstream agent to lose track of which handoff instructions apply to which asset, and makes partial re-runs (regenerating just one image) messy. One file per asset, always.

The per-asset markdown templating (the fixed `# Media Prompt — <id>` shape, the locked-reference block, the fenced JSON, the 5-point handoff instructions, and the index README) is now mechanical — write a manifest JSON once the Step 4/4.5 prompt objects are decided, then let the script emit every file:

1. Choose a per-project prompt-files folder, defaulting to `docs/media-prompts/` unless the project already has an established convention for handoff docs (check for an existing folder before creating a new one).
2. Write a manifest JSON (anywhere convenient, e.g. `docs/media-prompts/.manifest.json`, or a scratch path) with this shape:
   ```json
   {
     "lockedReferenceBullets": ["<concrete physical detail 1>", "<concrete physical detail 2>", "..."],
     "qualityBarLine": "Quality bar: professional commercial/editorial <photography|cinematography>, not a graded phone/social-media clip — see reconstruction_directive below for what to keep true vs. fully rebuild.",
     "assets": [
       { "id": "<slug from Step 4/4.5>", "type": "image", "prompt": { "...the full Step 4 JSON object..." } },
       { "id": "<slug>", "type": "video", "prompt": { "...the full Step 4.5 JSON object..." } }
     ]
   }
   ```
3. Run:
   ```bash
   node <skill-base-dir>/scripts/write-prompt-files.mjs --manifest <path-to-manifest.json> --out docs/media-prompts
   ```
   This writes one `docs/media-prompts/<id>.md` per asset in the exact fixed template shape (locked-reference block, fenced JSON prompt, 5-point handoff instructions), plus `docs/media-prompts/README.md` as the index table. The model's only job is deciding the JSON prompt content and locked-reference bullets (Steps 2.5–4.5) — the file-writing itself is mechanical.
4. If a batch is revising a prior batch (e.g. correcting quality issues from a previous run), update the manifest and re-run the script — it overwrites the same per-asset files in place. Manually add a short "Revision — <date>: <what changed and why>" note under each changed file's header after the script runs, rather than creating new versioned filenames, unless the user asks to keep both versions side by side.

## Step 5.5 — Build a references folder for the image/video-generation agent (whenever the user is handing this off to a separate AI/tool)

A prompt file alone is text-only — the user's actual image/video-generation agent will do much better with the real visual references sitting next to the prompt, not just described in prose. Whenever the user says they're about to run this through a generation agent/tool (their own coding agent, an AE/video tool, an image model), build a dedicated references folder, not just the `docs/media-prompts/` text files:

1. Create a project-root folder named descriptively for the handoff (e.g. `video generation/` for a video batch, `image generation/` for a photo batch, or one folder per asset if the assets are unrelated) — don't bury it inside `docs/`, since this is meant to be handed off wholesale, not read as project documentation.
2. Copy in:
   - The relevant per-asset prompt file(s) from `docs/media-prompts/` (copy, don't move — the `docs/media-prompts/` copy stays the project's authoritative record).
   - The real source clip(s)/photo(s) the prompt is grounded in, copied in full (not just described) — e.g. the actual `.mp4` from the raw-source folder.
   - One or more **actually-reviewed** preview stills (per Step 2.5's ffmpeg extraction) that clearly show the real subject/location the gen agent needs to reproduce — pick frames that show the real car/product/environment clearly, not motion-blurred or occluded ones.
   - If a prior generation attempt was rejected, do NOT silently drop the rejected output — either omit it entirely or include it explicitly labeled "rejected — do not use as a style/composition reference, kept only to show what not to repeat," so the gen agent doesn't mistake it for a target to match.
3. Write one `README.md` in that folder explaining, in plain language: what each file is, which one is the authoritative prompt, which references are for subject/location identity only (not for copying quality defects), and a ready-to-paste one-paragraph instruction the user can hand straight to their generation agent.
4. When revising after a rejected attempt, update this references folder in place (same folder, refreshed prompt copy, corrected/added reference stills) rather than creating a second parallel folder — the user should always have one current handoff folder per batch, not a growing pile of versions.

## Step 6 — Hand off

By this point every image has already been individually approved one at a time in Step 4's loop — this step is the final summary, not a new approval gate. Tell the user where the per-asset files were saved (the folder + count of image files + count of video files) and point to the index README. If a references folder was built (Step 5.5), give its path too. Remind them:

- This skill did not generate any images or video — each file is a self-contained prompt package for their image/video-generation agent to execute, save, and consider fully wired with no further code changes.
- Once media is generated and placed at each specified `save_path`, no manual wiring step should be necessary — flag it back to the skill/user only if a save path turns out not to match the actual codebase reference (this would indicate Step 1.4's inventory was wrong and should be corrected).
- The user's own review/approval of the generated media as final/production-ready still happens outside this skill (e.g. via `setup-website-project`'s Media gate) — this skill only produces the generation brief, not the approval.
- If the user reports a rejected result (wrong composition, doesn't look like their real place/product), don't just patch one field — re-verify Step 2.5's frame review actually happened (re-extract and re-look at source frames if it didn't), rewrite the prompt with harder, less ambiguous constraints on whatever was ambiguous, and refresh the references folder in place.

**Iterative self-improvement.** This skill is expected to keep improving from real runs, not stay frozen at its current version. After a batch is complete, ask whether anything in this run should become a new Gotcha for this skill (same real-time capture pattern as `setup-website-project`'s Final Output step) — a diagnosis that missed an obvious defect, a match in Step 1.5 that turned out wrong, a `reconstruction_directive` that was too generic despite Step 2.6's rule. If the user names something, write it into the Gotchas section below immediately, phrased model-agnostically. The `audit-run-logs` skill can also be run periodically against this skill's own usage history for the same purpose across multiple past runs, not just the one just finished.

## Gotchas (recurring issues from real runs — check these every time)

- **Hero images/video reading as generic "AI slop."** This has happened repeatedly across projects: a generated hero visual technically matches the brief but still reads as fake, generic, or stock-photo-like on sight, forcing a full manual redo after the client-facing review. Before finalizing any hero-slot prompt, double-check Step 2.6's `reconstruction_directive` is doing real work — vague "professional photography" language alone reliably produces this failure. Name the specific lighting rig, lens feel, and composition as concretely as the rest of this skill requires, and treat "does this look like a real photo of this specific business, not a generic stock scene" as a hard pass/fail check before handing the prompt off, not an afterthought.
- **Generated media produced but never actually wired into the site.** This has happened repeatedly: the prompt files get written and images get generated by the external agent, but the project's components never get updated to reference the new file, so the old placeholder stays live. This skill's own contract (Step 1.4, Step 5) already requires detecting and stating the exact `save_path` the code references so no further wiring step is needed — the failure mode in practice is that this handoff step gets skipped or the save path is wrong. After any batch is generated, verify the actual rendered site is showing the new asset (not just that the file exists at the path) before considering the batch done — a file sitting at the right path that the running app still isn't rendering is not a finished handoff.

## Rules

- Never generate images or video directly from this skill — JSON prompts only.
- Never bundle multiple assets' prompts into one shared markdown file — one file per image, one file per video, always, in every project.
- Never write a prompt grounded only in abstract palette/style language when real photography or video of the same subject/location already exists in the project — always mine it for concrete physical details first (Step 2.5).
- Never describe what a real video source clip shows from its filename, duration, or a single frame assumed to be representative — always extract and actually look at multiple real frames with `ffmpeg` first (Step 2.5.2). Guessing a clip's content has produced wrong prompts before.
- Never leave a composition-defining field (car/subject placement, framing, camera motion) as a soft "either/or" suggestion when a real risk of the gen agent choosing wrong exists — state it as a hard, unambiguous, non-negotiable constraint instead, especially after any prior attempt was rejected for getting that field wrong.
- Never write a prompt that merely tells the image/video-gen agent to "restyle," "re-grade," or "color-correct" a real source clip/photo without also explicitly specifying a professional reconstruction of lighting, focus, composition, resolution, and clutter (Step 2.6) — grading alone preserves the source's amateur photographic defects and is the most common cause of disappointing output.
- Never invent brand colors, fonts, or claims not already present in the project's own `DESIGN.md`/`CONTEXT.md`.
- Never let a reference/inspiration image or video (if the user supplies one for structural guidance) leak its own brand colors, fonts, or logos into the output prompt — same rule as `design-prompting`.
- For video prompts, never omit the `motion` field or leave it vague — an unspecified motion spec is the most common cause of a subject drifting out of frame or a clip that doesn't match its intended loop point.
- Always include explicit `do_not_invent_rules`, `negative_direction`, and `reconstruction_directive` per image/video — these are not optional boilerplate, they should reflect real risks for that specific asset.
- Always state a concrete minimum resolution (4K-equivalent by default) in every asset's `output_notes` — never leave resolution as an implied or vague "high quality."
- Always detect the current project's actual image/video reference convention in code (Step 1.4) before writing "no further wiring needed" into a handoff file — never assume a specific framework's convention (e.g. Next.js `public/images/`) applies to every project.
- Always confirm the imagery/footage inventory with the user before generating the full batch, unless they've already given you the exact list.
