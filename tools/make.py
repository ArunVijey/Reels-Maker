"""One command from a prepared story to a finished, checked reel:
  python tools/make.py NAME|NUMBER...             e.g. python tools/make.py stickers     or several, one after the other: 1 3 4
  python tools/make.py NAME --look=captions       big word-by-word captions (default: the post stays on screen and its text grows)
  python tools/make.py NAME --from=voice|cast|video     do these steps again: voice records new takes, cast keeps cast.json as edited by hand
It needs stories/NAME/story.json, the gameplay (tools/models/story-source/parkour.mp4) and the music (tools/story_music.json).
Finished steps are kept, so a stopped run carries on. Everything to check by eye or ear is listed at the end."""
import json, os, re, shutil, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
here = Path(__file__).parent; root = here.parent; os.chdir(root)
V, CH, VOX = (str(here / f"{p}/Scripts/python.exe") for p in ("venv", "models/venv-chatter", "models/venv-voxcpm"))
FF = str(root / "node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe"); GIT = Path(shutil.which("git")).parents[1]
BASH = next(str(p) for p in (GIT / "bin/bash.exe", GIT.parent / "bin/bash.exe", Path("C:/Program Files/Git/bin/bash.exe")) if p.exists())     # not the one in System32
GOOD, RUSHED, FEW, MORE = .855, 335, 4, 8      # speaker score a line should reach; words a minute it should stay under; takes for every line; extra takes for the lines that fail
opt = {k: v for k, _, v in (a[2:].partition("=") for a in sys.argv[1:] if a.startswith("--"))}
look, again = opt.get("look", "post"), opt.get("from", "")

def make(name):
    home = root / "stories" / name; spec = json.loads((home / "story.json").read_text(encoding="utf8")); lines = [l[0] for l in spec["lines"]]; last = len(lines) - 1
    pub = root / "public/stories" / name; pub.mkdir(parents=True, exist_ok=True); out = root / "out/stories" / name; out.mkdir(parents=True, exist_ok=True)
    takes = f"story-{name}"; acting = here / "models/acting"; env = dict(os.environ, STORY=name, PYTHONIOENCODING="utf8", PYTHONWARNINGS="ignore"); spent = []; notes = []
    def run(what, *cmd, **more):
        t = time.time(); r = subprocess.run([str(c) for c in cmd], env={**env, **more}, capture_output=True, text=True, encoding="utf8", errors="replace")
        if r.returncode: raise SystemExit(f"{name}: {what} failed\n{r.stdout[-1500:]}\n{r.stderr[-2500:]}")
        spent.append((what, time.time() - t)); print(f"  {what}: {time.time() - t:.0f}s", flush=True); return r.stdout
    print(f"{name}: {len(lines)} lines, {sum(len(l.split()) for l in lines)} words", flush=True); began = time.time()

    def score(r, n):     # which take: the approved voice first, then the right words, a lively but steady reading, a whole ending
        s = r["spk"] + (0 if r["ok"] else -.03) - .0004 * max(0, 200 - r["wpm"]) - .0008 * max(0, r["wpm"] - 300) + .0015 * min(r["range"], 14)
        return s - .05 * (r["tail"] < .02 and r["end_db"] > -30) - .04 * (r["pitch"] > 200) - .1 * (r["clip"] > 20)
    def words_right(r, n):
        import difflib; plain = lambda s: re.sub(r"[^a-z0-9 ]", "", s.lower())
        return r["ok"] or difflib.SequenceMatcher(None, plain(r["heard"]), plain(lines[n])).ratio() > (.8 if re.search(r"\d", r["heard"]) else .95)
    def choose():
        got = json.loads((acting / f"{takes}.pick.json").read_text()); best = []
        for n in range(len(lines)):
            c = [(score(r, n), k) for k, r in got.items() if int(k[:2]) == n and words_right(r, n)]; best.append(max(c)[1] if c else None)
        return got, best
    def measure(): run("listen to takes", V, here / "join_takes.py", "listen", takes, "--new"); run("score takes", CH, here / "story_takes.py")

    clip = pub / "clip.mp4"; side = ThreadPoolExecutor(1)
    cut = None if clip.exists() else side.submit(run, "cut gameplay", FF, "-y", "-v", "error", "-ss", spec["start"], "-i", here / "models/story-source/parkour.mp4", "-t", "52", "-an", "-r", "60", "-c:v", "libx264", "-preset", "medium", "-crf", "23", "-g", "30", "-pix_fmt", "yuv420p", clip)
    cast = home / "cast.json"
    if again == "voice" or not cast.exists():
        if again == "voice": shutil.rmtree(acting / takes, ignore_errors=True); shutil.rmtree(acting / f"{takes}_pairs", ignore_errors=True); (acting / f"{takes}.heard.json").unlink(missing_ok=True)
        if len(list((acting / takes).glob("*_[0-3].wav"))) < FEW * len(lines): run(f"voice, {FEW} takes a line", VOX, here / "story_act.py", "--from=0", f"--count={FEW}")
        measure(); got, best = choose(); weak = [n for n, b in enumerate(best) if (b is None or got[b]["spk"] < GOOD or got[b]["wpm"] > RUSHED) and not (acting / takes / f"{n:02d}_{FEW}.wav").exists()]
        if weak:
            print("  more takes for lines", [n + 1 for n in weak], flush=True)
            run("voice, more takes", VOX, here / "story_act.py", *weak, f"--from={FEW}", f"--count={MORE}")
            measure(); got, best = choose()
        if None in best: raise SystemExit(f"{name}: no take with the right words for line {best.index(None) + 1}: {lines[best.index(None)]}")
        a, b = spec["hush"]; wait = {1: .2, 2: .08, a: .35 if lines[a - 1][-1] in ".,?!\"" else .15, b + 1: .3, last: .25}
        cast.write_text(json.dumps(dict(about="Chosen by tools/make.py: take, extra silence before it (seconds), loudness change (dB). Edit, then run make.py NAME --from=cast.", lines=[[k, wait.get(n, 0), 0] for n, k in enumerate(best)]), indent=1))
        notes += [f'line {n + 1} is the least like your voice ({got[k]["spk"]}): "{lines[n]}"' for n, k in enumerate(best) if got[k]["spk"] < GOOD]
        notes += [f'line {n + 1}, heard as: "{got[k]["heard"]}" (script: "{lines[n]}")' for n, k in enumerate(best) if not got[k]["ok"]]
        print("  speaker scores", [got[k]["spk"] for k in best], flush=True); fresh = True
    else: fresh = again == "cast" or not (pub / "mix.wav").exists() or not (home / "timing.json").exists()
    if fresh:
        run("join", V, here / "story_join.py"); run("time words", CH, here / "align.py", name); run("hand over", V, here / "story_join.py", "copy"); print("  " + run("mix", V, here / "story_mix.py").strip())
    else: run("hand over", V, here / "story_join.py", "copy")
    if cut: cut.result()
    file = out / (f"{name}.mp4" if look == "post" else f"{name}-{look}.mp4")
    run("render", BASH, "tools/story_render.sh", file.relative_to(root).as_posix(), LOOK=look)

    music = json.loads((here / "story_music.json").read_text())[spec["music"]]["title"]; by = "licensed under CC BY 4.0: https://creativecommons.org/licenses/by/4.0/"
    tag = "#familydrama" if "family" in spec["forum"] or "inlaw" in spec["forum"] else "#pettyrevenge"
    if not (out / "caption.txt").exists(): (out / "caption.txt").write_text(f"{lines[0]} {lines[1]}\n(A story, told over parkour.)\n\n{tag} #storytime #redditstories #minecraftparkour\n\nGameplay by GameplaysForFree: https://youtu.be/3m6zubSVaeg, {by}, edited from the original\n\nNarration based on speaker p363 of the VCTK Corpus (CSTR, University of Edinburgh), {by}, synthesised with VoxCPM2\n\nMusic: \"{music}\" by Kevin MacLeod (incompetech.com), {by}, cut and re-levelled\n", encoding="utf8")
    seen = here / "models/checks"; seen.mkdir(exist_ok=True); sheet = seen / f"{file.stem}.png"
    print("  " + run("check the finished video", V, here / "story_check.py", file, sheet).strip().replace("\n", "\n  "))
    print(f"{name}: DONE in {(time.time() - began) / 60:.1f} minutes: {file}\n  frames to look at: {sheet}" + "".join("\n  listen: " + x for x in notes), flush=True)

index = json.loads((root / "stories/index.json").read_text()) if (root / "stories/index.json").exists() else {}; failed = []
for x in [a for a in sys.argv[1:] if not a.startswith("--")] or sys.exit(__doc__):
    try: make(index.get(x, x))
    except SystemExit as e: print(e, flush=True); failed.append(x)       # the others still get made
if failed: sys.exit("not finished: " + ", ".join(failed))
