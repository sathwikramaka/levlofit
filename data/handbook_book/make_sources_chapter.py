"""Writes 89-sources.md, the Handbook's closing list of every source in sources.json, in alphabetical order.

Run after adding a source: python3 -I data/handbook_book/make_sources_chapter.py, then build.py. build.py refuses to
build while the list and sources.json differ, so the back of the book never falls out of step with the citations.
"""
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent


def chapter_text() -> str:
    sources = json.loads((HERE / "sources.json").read_text(encoding="utf-8"))
    entries = sorted(sources.values(), key=lambda s: s.casefold())
    lines = [
        "slug: sources",
        "title: Sources",
        "summary: Every study, guideline and food table this Handbook cites, gathered in one list.",
        "",
        "## Chapter overview",
        "Each chapter cites its sources by number where they are used, and lists them at its end. This chapter gathers "
        f"all {len(entries)} of them in alphabetical order, so you can see the whole evidence base in one place.",
        "Each chapter's evidence notes say how strong the evidence behind a finding is. Levlofit keeps a register that "
        "records, for every finding, whether it was matched against a passage in the source's own text. That review was "
        "done by an AI reviewer, not by a doctor, so health questions still belong with your doctor.",
        "",
        "## All sources, A to Z",
    ]
    lines += [f"- {s}" for s in entries]
    return "\n".join(lines) + "\n"


if __name__ == "__main__":
    (HERE / "89-sources.md").write_text(chapter_text(), encoding="utf-8")
    print("wrote 89-sources.md")
