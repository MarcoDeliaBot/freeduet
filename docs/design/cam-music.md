# Cam's music: free libraries now, a local music model later (D218)

Decided by the maintainer on 28 November 2026: nobody on the team composes music; for now Cam does it
(no new member). Later the maintainer wants a member who creates music and searches free libraries, to be
made when he finds the right skills.

## Built so far

- Part 1, built: the skill `/find-free-music` for Cam (`openbot/examples/freeduet/skills.yaml`, no tools).
  He searches free libraries with his own browser, reads each track's licence on its own page, shows
  candidates, uses a track only after the person approves it, downloads only with the library's own
  download link, and writes a credits file beside the video. `/music-and-sound` points to it when the person has no track.
- Part 2, this document: design only, no code.
- Not verified: no live run of the skill; its text is not yet covered by a team eval (case proposed in the report of the pull request).

### Libraries, checked on 28 November 2026

| Library | Kept | Reason |
|---|---|---|
| Openverse (audio) | yes | An index of openly licensed and public domain works. It says it does not verify the licence of each work and tells users to check it before reuse, so the skill sends Cam to the source page. |
| Free Music Archive | yes | CC BY, BY-SA, CC0 and the NC and ND variants; its FAQ says a song in a video is a derivative work, so ND is excluded and NC needs a non-commercial video. Its older "FMA-Limited" licence forbids video: the skill excludes it. |
| Incompetech | yes | CC BY 4.0 with a stated credit line (title, "Kevin MacLeod (incompetech.com)", the licence and its address); a paid licence exists when credit is impossible. |
| ccMixter | yes | Each track carries its own Creative Commons licence and the terms say to check it and to credit as the author says. The site's own text is CC BY-NC, which does not touch the tracks. |
| Pixabay Music | yes | Its own licence summary allows free use, no credit required, with limits (no standalone resale, no misleading use). Only the summary page could be read; the full terms page failed to load, so the skill says "read as written on its current page". |
| Wikimedia Commons | dropped for now | Its licensing page could not be loaded in this session (twice), so its terms were not checked; it is not named in the skill. Add it when someone has read the page. |

## Music made by a model on the person's own card

This joins the planned row "Cam makes new clips and pictures with AI models" (D-number of that design to come),
with the same rules: free and local first, through a local tool the person installs (such as ComfyUI);
a paid cloud model only if the person switches it on, and capped by the spend ledger; every result is labelled AI-made
(the rule Cam already has); a model that is not free to use commercially is not offered; no member computer
reaches the person's own computer unless the person lets it (the open question of that row stays open).

### Candidates, read on 28 November 2026

| Model | Code | Weights | Vocals | Hardware | ComfyUI |
|---|---|---|---|---|---|
| ACE-Step 1.5 | MIT | MIT; the model card says the music may be used commercially | Lyrics in 50+ languages, or none; 10 s to 10 min | Runs with under 4 GB of VRAM (small model, reduced settings); CUDA recommended; ROCm, Apple MPS, Intel XPU and CPU listed; AMD reports it on Radeon cards and Ryzen AI with ROCm 7.2 | Yes, ComfyUI has a tutorial for it |
| YuE (and YuE2) | Apache 2.0 | Apache 2.0, outputs usable commercially; labelling as AI-made recommended | Lyrics to full songs | No official figure on the card; a third-party interface runs it on 8 GB with quantised models | YuE2 has a ComfyUI page (ComfyUI 0.36 or later); the licence of YuE2 was not stated there |
| Stable Audio Open 1.0 | Stability code | Stability AI Community License; commercial use refers to Stability's licence page | No realistic vocals; up to 47 s; better at effects than music | Not stated on the card | Yes (ComfyUI lists it) |
| Stable Audio 3.0 (Small, Medium) | not read | Stability AI Community License (an Enterprise licence above 1 million dollars a year in revenue) | Not stated | Small is meant for laptops | Announced for ComfyUI |
| MusicGen / AudioCraft | MIT | CC BY-NC 4.0: excluded | Instrumental | not checked | community nodes |
| DiffRhythm (base) | Apache 2.0 | Apache 2.0 for the base weights (1 min 35 s; the full-length model was "coming soon" on the card) | Lyrics | Not stated on the card | not checked |

Stable Audio models are left out of the recommendation because their licence has a revenue threshold and
a registration step (it is not a plain permissive licence), and Stable Audio Open makes no vocals. MusicGen
is excluded: non-commercial weights. DiffRhythm's card gave no hardware figure and a short length.

### Recommendation: ACE-Step 1.5

Reasons: the code and the weights are both MIT, with an explicit commercial-use statement on the weights;
it makes songs with or without lyrics up to ten minutes; it has a small-VRAM mode and ROCm launch scripts, so
people with an AMD card are not left out; and ComfyUI, the tool the AI row already plans to use, has a tutorial
for it. YuE is the second choice (Apache 2.0, full songs with lyrics) but its hardware needs are not documented
on its card.

Its training data is described by AMD's article as royalty-free, which this page did not verify; Cam says
"AI-made" and never "royalty-free" about its output. The model's own page asks users to check originality and not
to copy a protected style: the skill for it will say so.

Open questions for the design of the row, not decided here: how Cam's computer reaches ComfyUI on the person's
machine; the VRAM the person needs for a good result (the "under 4 GB" figure is for the small mode); whether the
first release is instrumental only.

Sources: https://github.com/ACE-Step/ACE-Step-1.5 ; https://huggingface.co/ACE-Step/Ace-Step1.5 ;
https://docs.comfy.org/tutorials/audio/ace-step/ace-step-v1-5 ;
https://www.amd.com/en/blogs/2026/commercial-grade-ai-music-generation-on-amd-ryzen-ai-and-radeon-ace-step-1-5.html ;
https://huggingface.co/m-a-p/YuE-s1-7B-anneal-en-cot ; https://docs.comfy.org/tutorials/audio/yue2/yue2 ;
https://huggingface.co/stabilityai/stable-audio-open-1.0 ;
https://stability.ai/news-updates/meet-stable-audio-3-the-model-family-built-for-artistic-experimentation-with-open-weight-models ;
https://huggingface.co/facebook/musicgen-small ; https://huggingface.co/ASLP-lab/DiffRhythm-base ;
https://freemusicarchive.org/faq ; https://incompetech.com/music/royalty-free/faq.html ;
https://ccmixter.org/terms ; https://openverse.org/about ; https://pixabay.com/service/license-summary/
