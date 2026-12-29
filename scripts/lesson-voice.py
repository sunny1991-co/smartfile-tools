"""Take finished lesson recordings into the site: lesson-voice.py FOLDER   (mp3 files "<chapter>-<part>.mp3" and times.json)
The words are in data/voice/*.txt. Only a chapter whose every part is there, made from today's words, is taken; the rest keep
the phone's own voice. Writes site/assets/voice/<chapter>-<part>-<line>.mp3 and site/assets/lesson-voice.js."""
import array, hashlib, json, re, shutil, subprocess, sys
from pathlib import Path

root, src = Path(__file__).resolve().parents[1], Path(sys.argv[1])
times, chapters, name = json.loads((src / "times.json").read_text()), {}, ""
for path in sorted((root / "data/voice").glob("*.txt")):
    for line in path.read_text(encoding="utf-8").strip().split("\n"):
        if line.startswith("@"):
            name = line[1:].strip()
            chapters[name] = []
        elif line.strip():
            chapters[name].append(" ".join(s.strip() for s in line.split(" / ")))
out, book, left = root / "site/assets/voice", {}, []


def pauses(mp3):
    log = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(mp3), "-af", "silencedetect=n=-35dB:d=0.18", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    return [float(x) for x in re.findall(r"silence_end: ([\d.]+)", log)]


def quietest(mp3, t):
    """No clear pause was heard at t: the middle of the nearest short pause, else of the quietest 40 ms, so that no word is cut."""
    log = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(mp3), "-af", "silencedetect=n=-30dB:d=0.06", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    short = [(float(e), float(d)) for e, d in re.findall(r"silence_end: ([\d.]+) \| silence_duration: ([\d.]+)", log)]
    end, long = min(short, key=lambda x: abs(x[0] - t))
    if abs(end - t) < 0.5:
        return round(end - long / 2, 3)
    raw = array.array("h", subprocess.run(["ffmpeg", "-loglevel", "error", "-ss", str(t - 0.3), "-t", "0.6", "-i", str(mp3),
                                           "-f", "s16le", "-ac", "1", "-ar", "8000", "-"], capture_output=True, check=True).stdout)
    i = min(range(0, len(raw) - 320, 40), key=lambda i: sum(x * x for x in raw[i:i + 320]))
    return round(t - 0.3 + (i + 160) / 8000, 3)


shutil.rmtree(out, ignore_errors=True)
out.mkdir()
for name, parts in chapters.items():
    if any(times.get(f"{name}-{i}", {}).get("text") != hashlib.sha256(t.encode()).hexdigest()[:12] or not (src / f"{name}-{i}.mp3").exists()
           for i, t in enumerate(parts, 1)):
        left.append(name)
        continue
    book[name] = []
    for i in range(1, len(parts) + 1):
        mp3, at = src / f"{name}-{i}.mp3", times[f"{name}-{i}"]["at"]
        quiet = pauses(mp3)
        ends = []
        for t in at[1:]:
            if min(abs(t - q) for q in quiet) > 0.05:
                ends.append(quietest(mp3, t))
                print("no pause at", name, i, t, "so cut at", ends[-1])
            else:
                ends.append(t - 0.12)
        # One file per line, cut inside the pause before it: a line can then start anywhere, on any server.
        cuts, mark = [0, *ends], hashlib.sha256()
        for j, t in enumerate(cuts):
            f = out / f"{name}-{i}-{j + 1}.mp3"
            end = ["-to", str(cuts[j + 1])] if j + 1 < len(cuts) else []
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-ss", str(t), *end, "-i", str(mp3), "-c", "copy", "-map_metadata", "-1",
                            "-fflags", "+bitexact", str(f)], check=True)
            mark.update(f.read_bytes())
        book[name].append([mark.hexdigest()[:8], len(cuts)])
(root / "site/assets/lesson-voice.js").write_text(
    "/* Recorded lectures, made by scripts/lesson-voice.py: for every part its version and its number of lines. */\n"
    "globalThis.SmartLessonVoice=" + json.dumps(book, separators=(",", ":")) + ";\n")
print(len(book), "chapters recorded:", *book)
print("not yet:", *left)
