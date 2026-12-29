"""Can a complete beginner read the Handbook? (owner request 2026-12-29)

  python -I -X utf8 data/handbook_book/plain_check.py            fails when a chapter breaks a rule below
  python -I -X utf8 data/handbook_book/plain_check.py --list     every place, chapter by chapter

1. Every training or food term a chapter uses has a plain meaning in the glossary (98-glossary.md). build.py puts the terms a
   chapter does not explain itself into its box "Words to know first", because people open chapters singly.
2. No statistics words (confidence interval, effect size, p value): the finding is said in plain words.
3. No sentence over 32 words.
4. No paragraph above school class 13 (Flesch-Kincaid), a rough count of sentence and word length.
The glossary and the list of sources are left out.
"""
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
SKIP = {"glossary", "sources"}
# glossary term: (how a chapter writes it, words that already explain it at that first use)
TERMS = {
    "Rep and set": (r"\breps?\b|\brepetitions?\b", r"a rep is|one full movement"),
    "g per kg": (r"\bg per kg\b|\bg/kg\b", r"for each kilo|for every kilo|times your (?:body )?weight"),
    "kcal": (r"\bkcal\b", r"kcal \(|calories \(kcal"),
    "RIR": (r"\bRIR\b|\breps? in reserve\b", r"more good reps|you could have done"),
    "RPE": (r"\bRPE\b", r"RPE \(|how hard"),
    "1RM": (r"\b1RM\b|\bone-rep(?:etition)? max(?:imum)?\b", r"lift once"),
    "Failure": (r"\b(?:to|near|from|short of|before|until|of|muscular|momentary|at|reach\w*|technical) failure\b", r"no more|cannot do another|could not do another|another (?:good |clean )?rep"),
    "Working set": (r"\b(?:working|hard) sets?\b", r"after (?:the |your )?warm"),
    "Volume": (r"(?<!this )(?<!the )(?<!each )(?<!Nutrition )(?<!main )\bvolumes?\b(?! [IV]+\b|\.)", r"sets (?:per|a|for each) muscle|how much training|how many sets"),
    "Load": (r"\bloads?\b(?! (?:of|on))", r"weight you|the weight"),
    "Compound exercise": (r"\bcompounds?\b(?! interest)|\bmulti-joint\b", r"several joints|more than one joint"),
    "Isolation exercise": (r"\bisolation\b|\bsingle-joint\b", r"one joint"),
    "Hypertrophy": (r"\bhypertroph\w+", r"muscle (?:growth|size)"),
    "Progressive overload": (r"\bprogressive overload\b", r"means raising|a little more"),
    "Double progression": (r"\bdouble progression\b", r"reps (?:first|within)"),
    "Deload": (r"\bdeload\w*", r"lighter week|easier week"),
    "Split": (r"\bPPL\b|\bbro split\b|\b(?:training|workout|upper/lower|body-part|push/pull/legs) splits?\b|\bA split\b", r"which (?:muscles|body)|how you share"),
    "Eccentric": (r"\beccentric\w*", r"lowering"),
    "Isometric": (r"\bisometric\w*", r"without mov|holding still"),
    "Range of motion": (r"\brange of motion\b", r"how far"),
    "Mobility": (r"\bmobility\b", r"how far|move a joint"),
    "Hinge": (r"\bhip hinges?\b|\bhinges?\b", r"hips? back|from the hips?"),
    "Bracing": (r"\bbrac(?:e|es|ing)\b", r"tighten|make your middle firm"),
    "Core": (r"\bcore\b(?! (?:idea|of|lifts?|message|habits?|reason))", r"belly|trunk"),
    "Superset": (r"\bsupersets?\b", r"back to back|without rest"),
    "Drop set": (r"\bdrop[- ]sets?\b", r"lighter weight|less weight"),
    "AMRAP": (r"\bAMRAP\b", r"as many"),
    "EMOM": (r"\bEMOM\b", r"every minute"),
    "Training max": (r"\btraining max\b", r"90%"),
    "Periodisation": (r"\bperiodi[sz]\w+", r"planned change"),
    "Autoregulation": (r"\bautoregulat\w+", r"that day"),
    "Taper": (r"(?<!V-)(?<!, )\btaper(?:s|ing|ed)?\b", r"before (?:a|the) (?:race|test)"),
    "Plyometrics": (r"\bplyometrics?\b", r"jump"),
    "HIIT": (r"\bHIIT\b|\bHIT\b", r"hard efforts"),
    "Zone 2": (r"\bzone 2\b", r"talk"),
    "Aerobic": (r"\baerobic\b", r"heart and lungs|cardio"),
    "Anaerobic": (r"\banaerobic\w*", r"without oxygen"),
    "VO2max": (r"\bVO2 ?max\b", r"most oxygen"),
    "Lactate threshold": (r"\blactate threshold\b|\bthreshold (?:run|pace|work|session|training)s?\b", r"could hold"),
    "Tempo run": (r"\btempo (?:runs?|pace)\b", r"comfortably hard"),
    "Running economy": (r"\brunning economy\b", r"how much (?:oxygen|energy)"),
    "BMR": (r"\bBMR\b", r"at rest|lying still"),
    "TDEE": (r"\bTDEE\b", r"use in a day"),
    "NEAT": (r"\bNEAT\b", r"not exercise|chores"),
    "BMI": (r"\bBMI\b", r"height"),
    "Calorie deficit": (r"\bdeficits?\b(?! (?:of water|in))", r"less (?:energy |food )?than you (?:burn|use)|fewer calories"),
    "Calorie surplus": (r"\bsurplus\w*", r"more (?:energy |food )?than you (?:burn|use)"),
    "Maintenance": (r"\bmaintenance\b(?! (?:dose|plan))", r"weight (?:stays|steady)|stays the same|as you use"),
    "Macros": (r"\bmacro(?:s|nutrients?)\b", r"protein, carb"),
    "Micronutrients": (r"\bmicronutrients?\b", r"vitamin"),
    "Amino acids": (r"\bamino acids?\b", r"building blocks?"),
    "Leucine": (r"\bleucine\b", r"building block"),
    "Creatine": (r"\bcreatine\b", r"powder|stored in"),
    "Glycogen": (r"\bglycogen\b", r"stored? (?:carb|sugar)|stored in"),
    "Electrolytes": (r"\belectrolytes?\b", r"salts?"),
    "Lean mass": (r"\blean (?:body )?mass\b|\bfat-free mass\b", r"muscle with its water|everything (?:that is )?not fat"),
    "Body composition": (r"\bbody composition\b", r"how much of (?:you|your)"),
    "Recomposition": (r"\brecomp\w*", r"at the same time"),
    "Ultra-processed": (r"\bultra-processed\b", r"packaged|such as"),
    "DOMS": (r"\bDOMS\b", r"soreness"),
    "Sarcopenia": (r"\bsarcopenia\b", r"loss of"),
    "RED-S": (r"\bRED-S\b", r"too little"),
    "Lats": (r"\blats?\b", r"back muscles?|sides? of your back"),
    "Delts": (r"\bdelts?\b|\bdeltoids?\b", r"shoulder"),
    "Pecs": (r"\bpecs?\b(?! deck)|\bpectoral\w*", r"chest"),
    "Triceps": (r"\btriceps\b", r"back of (?:the|your) (?:upper )?arm"),
    "Quads": (r"\bquads?\b|\bquadriceps\b", r"front of (?:the|your) (?:thigh|leg)"),
    "Hamstrings": (r"\bhamstrings?\b", r"back of (?:the|your) (?:thigh|leg)"),
    "Glutes": (r"\bglutes?\b", r"buttock|bottom"),
    "ACSM": (r"\bACSM\b", r"American College"),
    "ISSN": (r"\bISSN\b", r"International Society"),
    "NSCA": (r"\bNSCA\b", r"National Strength"),
    "ICMR-NIN": (r"\bICMR\b", r"Indian Council|India's"),
    "WHO": (r"\bWHO\b", r"World Health"),
}
# Everyday or other meanings in these chapters: a load of food, a knee brace, the V-taper.
NOT_HERE = {
    "Load": {"budget-nutrition", "supplements-guide", "eating-out", "nutrition-myths", "sustainable-habits", "womens-training"},
    "Volume": {"eating-out"}, "Taper": {"v-taper"}, "Bracing": {"aches-and-sprains"}, "Calorie deficit": {"hydration"},
}
CASED = {"kcal", "RIR", "BMR", "BMI", "NEAT", "HIIT", "ACSM", "ISSN", "NSCA", "ICMR-NIN", "WHO", "DOMS"}
STATS = re.compile(r"\bconfidence intervals?\b|\bCI\b|\beffect sizes?\b|\bp ?[<=>] ?0|\bstandard(?:i[sz]ed)? mean difference\b|\bSMD\b|\bstandard deviations?\b|\bstatistically\b|\bheterogene\w+|\bcredible interval\w*|\bintervals? cross\w+|\bmeta-regression\w*|\bodds ratios?\b|\brelative risk\b|\bhazard ratios?\b|\(r (?:about|=)|\bg = |\bdose-response\b|-0\.\d+ to|\bcorrelat\w+|\bmeta-analy\w+|\brandomi[sz]ed\b|\(-?\d?\.\d+|\(-?\d\.\d+(?:, -?\d| to -?\d\.\d+\))|\d(?:\.\d+)?, -?\d\.\d+ to -?\d\.\d+|\bprospective\b|\bcohort\b|\bnon-?linear\b|\bblinded\b|\bcontrolled trials?\b|\bdeleterious\b|\battenuat\w+|\bantagonist\w*|\bproprioc\w+|\bneuromuscular\b|\bhypox\w+|\bmyofib\w+|\bthermic\b|\bbioavailab\w+|\bexploratory\b|\bobservational\b|\bsystematic\b|\bmoderate-certainty\b|\bpercentile\w*|\bintervention\w*|\bparticipants?\b|\bmechanis\w+|\bplacebo\b|\bconfound\w*|\bposition stand\b|\bconsensus\b|\bphysiolog\w+|\bmetaboli[ct]\w*\b|\bepidemiolog\w+|\basymmetr\w+|\bintake\b", re.I)
LONG = 32
HARD = 13


def body(path):
    text = path.read_text(encoding="utf-8")
    slug = re.search(r"^slug: (.*)$", text, re.M)[1].strip()
    return slug, text


def plain(line):
    line = re.sub(r"\{[a-z0-9-]+\}", "", line)
    line = re.sub(r"\[\[[^|\]]*\|([^\]]*)\]\]", r"\1", line)
    return line.replace("**", "").strip()


def glossary():
    text = (HERE / "98-glossary.md").read_text(encoding="utf-8")
    return dict(re.findall(r"^\| ([^|]+?) \| ([^|]+?) \|$", text, re.M))


def unexplained(text):
    """The terms a chapter uses without explaining them on or before the line of first use, in reading order."""
    slug = re.search(r"^slug: (.*)$", text, re.M)[1].strip()
    lines, before, out, seen = text.splitlines(), "", [], {t for t, where in NOT_HERE.items() if slug in where}
    start = next(i for i, l in enumerate(lines) if not l.strip())
    for raw in lines[start:]:
        # Headings and links name things; the words that explain them come with the text.
        words = re.sub(r"^#+ .*|^:: .*|^::$", "", re.sub(r"\[\[[^\]]*\]\]", " ", raw)).replace("**", "")
        words = re.sub(r"\{[a-z0-9-]+\}", "", words)
        before += " " + plain(raw)
        hits = []
        for name, (term, ok) in TERMS.items():
            m = name not in seen and re.search(term, words, 0 if name in CASED else re.I)
            if m:
                seen.add(name)
                if not re.search(ok, before, re.I):
                    hits.append((m.start(), name))
        out += [n for _, n in sorted(hits)]
    return out


def level(t):
    """Flesch-Kincaid school class."""
    words = t.split()
    def syllables(w):
        w = re.sub("[^a-z]", "", w.lower())
        n = len(re.findall("[aeiouy]+", w))
        return max(1, n - (w.endswith("e") and not w.endswith("le") and n > 1))
    sentences = [s for s in re.split(r"[.!?:;]\s+", t) if s.strip()]
    return 0.39 * len(words) / len(sentences) + 11.8 * sum(map(syllables, words)) / len(words) - 15.59


def problems(text):
    lines, known = text.splitlines(), glossary()
    start = next(i for i, l in enumerate(lines) if not l.strip())
    out = [(0, "term", t) for t in unexplained(text) if t not in known]
    for n, raw in enumerate(lines[start:], start + 1):
        line = plain(raw)
        for m in STATS.finditer(line):
            out.append((n, "stats", m[0]))
        body_ = re.sub(r"^[>\-#\s]+", "", line)
        if " | " not in raw and not re.match(r"> (?:evidence|warn|tip):|#|\|", raw) and len(body_.split()) > 12 and level(body_) > HARD:
            out.append((n, "hard", f"class {level(body_):.0f}"))
        cells = line.split("|") if " | " in raw else [re.sub(r"^[>\-#\s]+", "", line)]
        for c in cells:
            for s in re.split(r"(?<=[.!?:;])\s+", c):
                if len(s.split()) > LONG:
                    out.append((n, "long", f"{len(s.split())} words: {s[:70]}"))
    return out


def main():
    total, per = {"term": 0, "stats": 0, "long": 0, "hard": 0}, []
    for path in sorted(HERE.glob("[0-9][0-9]-*.md")):
        slug, text = body(path)
        if slug in SKIP:
            continue
        found = problems(text)
        per.append((path.name, found))
        for _, kind, _ in found:
            total[kind] += 1
    for name, found in per:
        if found and "--list" in sys.argv:
            print(name)
            for n, kind, what in found:
                print(f"  {n}: {kind}: {what}")
    clean = sum(not f for _, f in per)
    print(f"{clean} of {len(per)} chapters plain; terms without a meaning {total['term']}, statistics words {total['stats']}, long sentences {total['long']}, hard paragraphs {total['hard']}")
    return 0 if clean == len(per) else 1


if __name__ == "__main__":
    sys.exit(main())
