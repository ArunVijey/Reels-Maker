"""What is said, word for word, and how each line is acted: the parking spot story, or stories/NAME/story.json when STORY=NAME is set."""
import json, os, re
from pathlib import Path

STORY = os.environ.get("STORY", "parking")
ROOT = Path(__file__).parent.parent; HOME = ROOT / "stories" / STORY
TAKES = "story" if STORY == "parking" else f"story-{STORY}"     # folder of takes in models/acting

ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(); TENS = "- - twenty thirty forty fifty sixty seventy eighty ninety".split()
def spell(n): return ONES[n] if n < 20 else TENS[n // 10] + (ONES[n % 10] if n % 10 else "") if n < 100 else ONES[n // 100] + "hundred" + (spell(n % 100) if n % 100 else "") if n < 1000 else str(n)
def norm(s):
    """A word as compared between the script and what a transcriber writes."""
    s = re.sub(r"\b80th\b", "eightieth", s) if STORY != "parking" else s
    if STORY != "parking": s = re.sub(r"\d+", lambda m: spell(int(m[0])), s)
    return re.sub(r"[^a-z0-9]", "", s.lower().replace("neighbor", "neighbour").replace("$80", "eightybucks").replace("80", "eighty").replace("3 ", "three "))

def ends(lv):
    """First and last 10 ms step of real speech, given each step's loudness. The takes open on breath and hiss."""
    loud = [i for i in range(len(lv) - 1) if lv[i] > max(lv) * .09 and lv[i + 1] > max(lv) * .09]
    return max(0, loud[0] - 6), [i for i, x in enumerate(lv) if x > max(lv) * .035][-1]

STYLE = "fast, casual, telling a friend a wild story, "
LINES = [(say, STYLE + how) for say, how in [
 ("My neighbour stole my parking spot every day for a year.", "fed up, hooking you"),
 ("So I gave it to him.", "sly, with a knowing little smile"),
 ("I was paying for that spot. Eighty bucks a month.", "annoyed"),
 ('Every time I complained, he\'d shrug and say, "Didn\'t see your name on it."', "annoyed, then a smug lazy imitation for the quoted words"),
 ("So I put up a sign with my name on it.", "pleased with himself, smug, drawing the words out"),
 ("He parked on top of the sign.", "disbelief, deadpan, slow and dry"),
 ("The building did nothing.", "flat and unimpressed"),
 ("I was parking three streets away, in the rain, carrying groceries.", "exasperated, building up"),
 ("Then I got a new job, and I had to move.", "lighter, a turn in the story, relaxed, savouring the good news"),
 ('On my last day, I knocked on his door, smiled, and said, "The spot\'s all yours."', "too sweet, sugary on the quoted words"),
 ("He actually thanked me. He even shook my hand.", "amused disbelief, half laughing"),
 ("What I didn't mention was who had just rented it.", "conspiratorial, sharing a secret"),
 ("A towing company.", "a bit slower, deadpan, relishing every word, saying each word very clearly"),
 ("Monday, his car was gone. Tuesday, gone again. Wednesday, he called me, screaming.", "building, gleeful"),
 ('So I asked him, "Didn\'t you see their name on it?"', "smug and triumphant, savouring every word of the question"),
]]
PAIRS = [(0, 1), (5, 6), (11, 12), (1, 2), (4, 5), (7, 8), (13, 14)]     # lines also acted two at a time (story_act.py pairs)
if STORY != "parking":
    SPEC = json.loads((HOME / "story.json").read_text(encoding="utf8"))
    LINES = [(say, STYLE + how) for say, how in SPEC["lines"]]; PAIRS = [tuple(p) for p in SPEC["pairs"]]
def half(pair, k): return 20 + k + (20 if pair > 2 else 0)     # take number of a half cut from pair number `pair`, take k
