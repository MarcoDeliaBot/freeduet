#!/bin/sh
# Build check of the member computer's FFmpeg (docs/M1_PLAN.md section 409, D478). Ours.
#
#   ffmpeg-ready.sh VERSION
#
# It fails when `ffmpeg` or `ffprobe` is not VERSION, when the build is a nonfree one, when an encoder, decoder,
# muxer or filter that the members' skills and checks use is missing, or when a one-second clip (H.264 and AAC in
# MP4) cannot be written, read back, measured with ebur128 and cut at a scene change.
set -eu

expected="${1:?usage: ffmpeg-ready.sh VERSION}"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

fail() {
  echo "ffmpeg-ready: $*" >&2
  exit 1
}

for tool in ffmpeg ffprobe; do
  command -v "$tool" >/dev/null || fail "$tool is not on the PATH"
  found="$("$tool" -version | awk 'NR == 1 { print $3 }')"
  [ "$found" = "$expected" ] || fail "$tool is version '$found', not the pinned '$expected'"
done

ffmpeg -hide_banner -buildconf >"$work/buildconf"
! grep -q -e '--enable-nonfree' "$work/buildconf" || fail "this is a nonfree build, which may not be passed on"

# $1 is the kind asked of ffmpeg (-encoders, -decoders, -muxers, -filters); the rest are names. In all four
# listings the name is the second column; a demuxer or muxer line can hold several names joined by commas.
need() {
  kind="$1"
  shift
  ffmpeg -hide_banner "-$kind" 2>/dev/null | awk '{ n = split($2, a, ","); for (i = 1; i <= n; i++) print a[i] }' >"$work/$kind"
  for name in "$@"; do
    grep -qx -e "$name" "$work/$kind" || fail "missing from -$kind: $name"
  done
}

need encoders libx264 libx264rgb libx265 libvpx libvpx-vp9 libsvtav1 prores_ks ffv1 qtrle png mjpeg gif libwebp \
  aac libopus libvorbis libmp3lame flac pcm_s16le pcm_s16be pcm_s24le srt ass mov_text rawvideo
need decoders h264 hevc vp8 vp9 libdav1d mpeg4 prores mjpeg png gif webp aac mp3 opus vorbis flac pcm_s16le
need muxers mp4 mov matroska webm mpegts gif image2 ipod wav mp3 ogg flac srt ass null framemd5 rawvideo s16le
need demuxers concat mov matroska avi mp3 wav srt ass image2
need filters ebur128 loudnorm sidechaincompress silencedetect volumedetect amix adelay atrim apad asetpts afade \
  highpass aresample scdet select showinfo signalstats metadata palettegen paletteuse tile hstack xstack scale crop \
  pad overlay fps tpad xfade concat zoompan drawtext subtitles ass zscale tonemap vidstabdetect vidstabtransform \
  testsrc2 sine color anoisesrc aevalsrc

# One second: half black, half test pattern, so there is one scene change, with a tone.
ffmpeg -v error -nostdin -y \
  -f lavfi -i "color=c=black:s=320x240:r=30:d=0.5" -f lavfi -i "testsrc2=s=320x240:r=30:d=0.5" \
  -f lavfi -i "sine=f=440:r=48000:d=1" \
  -filter_complex "[0:v][1:v]concat=n=2:v=1:a=0[v]" -map "[v]" -map 2:a \
  -c:v libx264 -pix_fmt yuv420p -c:a aac -movflags +faststart "$work/clip.mp4"
codecs="$(ffprobe -v error -show_entries stream=codec_name -of csv=p=0 "$work/clip.mp4" | tr '\n' ' ')"
[ "$codecs" = "h264 aac " ] || fail "the test clip holds '$codecs', not 'h264 aac '"
ffmpeg -hide_banner -nostdin -i "$work/clip.mp4" -af ebur128=peak=true -vn -f null - 2>"$work/loudness"
grep -q 'I: *-[0-9.]* LUFS' "$work/loudness" || fail "ebur128 did not measure the test clip"
ffmpeg -hide_banner -nostdin -i "$work/clip.mp4" -vf "select='gt(scene,0.3)',showinfo" -an -f null - 2>"$work/scenes"
grep -q 'pts_time:0\.5' "$work/scenes" || fail "scene detection did not find the cut at 0.5 s"

# Text in the picture needs a font that fontconfig finds: both ways the skills write it.
printf '1\n00:00:00,000 --> 00:00:01,000\nready\n' >"$work/s.srt"
ffmpeg -v error -nostdin -y -i "$work/clip.mp4" \
  -vf "subtitles=$work/s.srt,drawtext=text=ready:font=Sans:fontsize=24" -frames:v 1 "$work/text.png"
test -s "$work/text.png" || fail "subtitles and drawtext wrote no frame"

echo "ffmpeg-ready: $expected"
