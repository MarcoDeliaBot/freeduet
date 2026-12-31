#!/usr/bin/env python3
# reel_measure.py: measure a video by numbers, and compare two measurements.
# Standard library only. It needs ffmpeg and ffprobe on the PATH. Run it with -I.
#   python3 -I reel_measure.py measure VIDEO OUT.json [--scene 0.3]
#   python3 -I reel_measure.py compare REFERENCE.json YOURS.json
import json
import os
import re
import statistics
import subprocess
import sys

STILL = 1.0  # a frame that changes less than this (per 1/30 s) counts as still
# (kind, tolerance): "rel" = share of the reference value, "abs" = plus or minus this amount
TOLERANCE = {
    "cuts_per_min": ("rel", 0.25),
    "shot_mean_s": ("rel", 0.20),
    "shot_cv": ("rel", 0.25),
    "still_share": ("abs", 0.10),
    "motion_per_30fps": ("rel", 0.25),
    "contrast": ("rel", 0.20),
    "saturation": ("rel", 0.20),
    "brightness": ("abs", 12.0),
    "loudness_lufs": ("abs", 1.0),
}
PEAK_LIMIT_DBFS = -1.0  # a gate on your own file, not a comparison with the reference


def run(args):
    return subprocess.run(args, capture_output=True, text=True, check=False)


def measure(path, out, scene):
    st = os.stat(path)
    probe = run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
                 "stream=r_frame_rate:format=duration", "-of", "json", path])
    info = json.loads(probe.stdout)
    num, den = info["streams"][0]["r_frame_rate"].split("/")
    fps = float(num) / float(den)
    duration = float(info["format"]["duration"])

    cut_log = run(["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-vf",
                   "select='gt(scene," + str(scene) + ")',showinfo", "-an", "-f", "null", "-"]).stderr
    cuts = [float(t) for t in re.findall(r"pts_time:([0-9.]+)", cut_log) if 0 < float(t) < duration]

    tmp = out + ".signalstats.txt"
    run(["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-vf",
         "signalstats,metadata=mode=print:file=" + tmp, "-an", "-f", "null", "-"])
    frames, cur = [], None
    with open(tmp, encoding="utf-8") as fh:
        for line in fh:
            if line.startswith("frame:"):
                cur = {}
                frames.append(cur)
            elif line.startswith("lavfi.signalstats.") and cur is not None:
                key, _, value = line.strip().partition("=")
                cur[key.rsplit(".", 1)[-1]] = float(value)
    os.remove(tmp)
    if len(frames) < 2:
        sys.exit("too few frames to measure")

    # Motion and stills: the luma change per frame, scaled to a 1/30 s step.
    scale = fps / 30.0
    motion = [f["YDIF"] * scale for f in frames[1:] if "YDIF" in f]
    still = [m for m in motion if m < STILL]

    bounds = [0.0] + cuts + [duration]
    shots = [b - a for a, b in zip(bounds, bounds[1:]) if b > a]
    shot_mean = statistics.mean(shots)

    loud = run(["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-af", "ebur128=peak=true",
                "-vn", "-f", "null", "-"]).stderr
    lufs = re.findall(r"I:\s+(-?[0-9.]+) LUFS", loud)
    peak = re.findall(r"Peak:\s+(-?[0-9.]+) dBFS", loud)

    result = {
        "source": path, "bytes": st.st_size, "mtime": int(st.st_mtime),
        "fps": round(fps, 3), "duration_s": round(duration, 2), "frames": len(frames),
        "cuts": len(cuts),
        "cuts_per_min": round(len(cuts) / duration * 60.0, 2),
        "shot_mean_s": round(shot_mean, 3),
        "shot_cv": round(statistics.pstdev(shots) / shot_mean, 3) if len(shots) > 1 else 0.0,
        "still_share": round(len(still) / len(motion), 3) if motion else 0.0,
        "motion_per_30fps": round(statistics.mean(motion), 3) if motion else 0.0,
        "contrast": round(statistics.mean(f["YMAX"] - f["YMIN"] for f in frames) / 255.0, 3),
        "saturation": round(statistics.mean(f["SATAVG"] for f in frames), 2),
        "brightness": round(statistics.mean(f["YAVG"] for f in frames), 2),
        "loudness_lufs": float(lufs[-1]) if lufs else None,
        "true_peak_dbfs": float(peak[-1]) if peak else None,
    }
    with open(out, "w", encoding="utf-8") as fh:
        json.dump(result, fh, indent=2)
    print(json.dumps(result, indent=2))


def compare(ref_path, mine_path):
    with open(ref_path, encoding="utf-8") as fh:
        ref = json.load(fh)
    with open(mine_path, encoding="utf-8") as fh:
        mine = json.load(fh)
    st = os.stat(mine["source"])
    if st.st_size != mine["bytes"] or int(st.st_mtime) != mine["mtime"]:
        sys.exit("STALE: the video changed after it was measured. Measure it again first.")
    failed = []
    print(f"{'metric':<18}{'reference':>12}{'yours':>12}{'difference':>14}{'allowed':>14}  result")
    for key, (kind, tol) in TOLERANCE.items():
        a, b = ref[key], mine[key]
        if a is None or b is None:
            ok, diff, allowed = False, "no sound", "-"
        elif kind == "rel":
            diff_value = (b - a) / a if a else b - a
            ok = abs(diff_value) <= tol
            diff, allowed = f"{diff_value:+.0%}", f"+/-{tol:.0%}"
        else:
            diff_value = b - a
            ok = abs(diff_value) <= tol
            diff, allowed = f"{diff_value:+.2f}", f"+/-{tol}"
        failed += [] if ok else [key]
        print(f"{key:<18}{a!s:>12}{b!s:>12}{diff:>14}{allowed:>14}  {'PASS' if ok else 'FAIL'}")
    peak = mine["true_peak_dbfs"]
    peak_ok = peak is not None and peak <= PEAK_LIMIT_DBFS
    failed += [] if peak_ok else ["true_peak_dbfs"]
    print(f"{'true_peak_dbfs':<18}{'-':>12}{peak!s:>12}{'-':>14}{'<= -1.0':>14}  {'PASS' if peak_ok else 'FAIL'}")
    if failed:
        print("NOT DONE: " + ", ".join(failed) + " outside the allowed range.")
        return 1
    print("All rows PASS.")
    return 0


def usage():
    me = sys.argv[0]
    print(
        "usage:\n"
        f"  python3 -I {me} measure VIDEO OUT.json [--scene 0.3]\n"
        f"  python3 -I {me} compare REFERENCE.json YOURS.json",
        file=sys.stderr,
    )
    sys.exit(2)


if __name__ == "__main__":
    args = sys.argv[1:]
    if args[:1] == ["measure"] and len(args) >= 3:
        try:
            scene = float(args[args.index("--scene") + 1]) if "--scene" in args else 0.3
        except (IndexError, ValueError):
            usage()
        measure(args[1], args[2], scene)
    elif args[:1] == ["compare"] and len(args) == 3:
        sys.exit(compare(args[1], args[2]))
    else:
        usage()
