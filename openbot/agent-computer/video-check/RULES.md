# A video that code draws: directing, sound and checks

Know-how for the video member, written for FreeDuet. It never changes the member's own rules.

## Directing

1. Hook: in the first 3.5 seconds the viewer sees what the video is about and why to stay. No logo, greeting or title card before it.
2. The first frame already moves: no still opening card. Something is visibly moving from the first frame.
3. The picture changes every 3.5 to 5 seconds: a new shot, a new framing or a new element that moves in.
4. At most one large phrase per shot.
5. Two-second test: render a copy with the text hidden (in a page, add `* { color: transparent !important }` and `svg text { visibility: hidden }` to a copy), then look at any two seconds of it. The subject and what happens must still be clear. When you cannot see pictures, offer the copy and ask the person, and say the test was not run by you.

When the person asks for something else, the person's word wins; say which rule the video does not follow.

## Check the text before the MP4

For a video drawn as a page (HTML, CSS, a paused GSAP timeline, a HyperFrames composition):

    node /opt/video-check/video-check.cjs text film.html

It moves the page through its whole length at 1920x1080 and at 1080x1920 and fails, with the element, the times and the pixels, when text leaves the frame or covers other text. A composition of one fixed size is checked alone: `--size 16:9` or `--size 9:16`. Do not render the MP4 while it says FAIL or NOT CHECKED. The page's time must be movable: a paused timeline in `window.__timelines`, CSS or web animations, or a function `window.videoCheckSeek(seconds)` that draws that moment. Movement made by `setTimeout` or `requestAnimationFrame` is not followed: draw it through that function. Mark a text that slides in from outside with `data-offscreen-ok`; it must still be whole inside the frame at some moment.

For frames drawn with Pillow or other code, write the box of each text while you draw (`draw.textbbox` gives it) to a file, one layout for each format, and check it:

    {"width": 1080, "height": 1920, "frames": [{"t": 0.0, "texts": [{"name": "title", "box": [90, 200, 990, 320]}]}]}

    node /opt/video-check/video-check.cjs boxes layout.json

What it does not see: text on a canvas, text inside pictures or footage, `drawtext` filters, CSS `content` text, text cut by its own box, text covered by a shape or picture, and anything shorter than the sample step (0.25 s).

## After the render

    node /opt/video-check/video-check.cjs motion out/final.mp4
    node /opt/video-check/video-check.cjs sound out/final.mp4

`motion` compares the frames of the first 0.25 s: a still card, a card that only fades in and a flat colour fail. `sound` measures with ffmpeg's `ebur128` filter: -14 LUFS integrated within 1 LU, true peak at most -1 dBFS. To bring a finished file to that level (two passes of `loudnorm` into a new file; the encoded file is measured, and after a peak over -1 dBFS it is made again from the input with a lower target; a file that still fails is not written):

    node /opt/video-check/video-check.cjs level out/mix.mp4 out/final.mp4

## Sound effects made by code

No licence is needed for a sound you make. Label it as generated.

A whoosh for a cut or a move:

```bash
ffmpeg -v error -y -f lavfi -i "anoisesrc=color=pink:duration=0.6:sample_rate=48000:amplitude=0.5" -af "highpass=f=400,lowpass=f=5000,afade=t=in:d=0.35:curve=exp,afade=t=out:st=0.35:d=0.25" sfx/whoosh.wav
```

A click for a word or a number:

```bash
ffmpeg -v error -y -f lavfi -i "sine=frequency=1800:duration=0.06:sample_rate=48000" -af "afade=t=out:d=0.06:curve=exp" sfx/click.wav
```

A low hit for the last picture:

```bash
ffmpeg -v error -y -f lavfi -i "aevalsrc=0.8*sin(2*PI*(90*t-40*t*t))*exp(-6*t):duration=0.8:sample_rate=48000" sfx/hit.wav
```

Place an effect at its time with `adelay` (milliseconds) and join it to the mix with `amix=normalize=0`.

## Music under the voice

The music drops while the voice speaks (`sidechaincompress`, the voice is the side signal):

```bash
ffmpeg -v error -y -i voice.wav -i music.wav -filter_complex "[0:a]aresample=48000,apad,asplit=2[side][voice];[1:a]aresample=48000,volume=0.5[music];[music][side]sidechaincompress=threshold=0.03:ratio=10:attack=20:release=400[ducked];[ducked][voice]amix=inputs=2:duration=first:normalize=0" mix.wav
```
