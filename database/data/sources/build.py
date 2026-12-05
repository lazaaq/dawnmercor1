#!/usr/bin/env python3
"""
Susun paket soal TKA dari file sumber ringkas menjadi format JSON yang dibaca TryoutImporter.

Format sumber (satu file per mapel, di folder paket):
{
  "subject": "matematika",            # kode mapel dari SubjectSeeder
  "duration_minutes": 75,
  "groups": [                         # satu stimulus dipakai beberapa soal
    {"stimulus": "<p>...</p>" | null,
     "questions": [
       {"body": "...", "options": ["...", "..."], "answer": [1],   # indeks opsi benar (0 = A)
        "explanation": "...", "type": "single|complex"}             # type opsional: >1 kunci = complex
     ]}
  ]
}

Pemakaian:
  python3 database/data/sources/build.py database/data/sources/tka-sma-2026-a database/data/paket/tka-sma-2026-paket-a.json
"""
import json
import sys
from collections import Counter
from pathlib import Path

ORDER = ["bahasa-indonesia", "matematika", "bahasa-inggris", "fisika", "kimia", "biologi", "ekonomi"]
LETTERS = "ABCDEFGH"


def build(src_dir: Path, meta: dict) -> dict:
    files = sorted((p for p in src_dir.glob("*.json") if p.name != "meta.json"),
                   key=lambda p: ORDER.index(p.stem) if p.stem in ORDER else 99)
    sections, problems = [], []

    for path in files:
        data = json.loads(path.read_text(encoding="utf-8"))
        questions, keys = [], Counter()

        for g, group in enumerate(data["groups"], 1):
            for q in group["questions"]:
                n = len(questions) + 1
                where = f"{path.stem} no.{n}"
                answer = sorted(set(q["answer"]))
                qtype = q.get("type") or ("complex" if len(answer) > 1 else "single")

                if not answer or any(i < 0 or i >= len(q["options"]) for i in answer):
                    problems.append(f"{where}: indeks kunci tidak valid {q['answer']}")
                if qtype == "single" and len(answer) != 1:
                    problems.append(f"{where}: PG harus tepat 1 kunci")
                if qtype == "complex" and len(answer) < 2:
                    problems.append(f"{where}: PG kompleks sebaiknya punya >= 2 kunci")
                if len(set(q["options"])) != len(q["options"]):
                    problems.append(f"{where}: ada opsi kembar")
                if not q.get("explanation"):
                    problems.append(f"{where}: pembahasan kosong")
                if qtype == "single":
                    keys[LETTERS[answer[0]]] += 1

                questions.append({
                    "type": qtype,
                    "stimulus": group.get("stimulus"),
                    "body": q["body"],
                    "explanation": q["explanation"],
                    "options": [
                        {"body": text, **({"correct": True} if i in answer else {})}
                        for i, text in enumerate(q["options"])
                    ],
                })

        complex_count = sum(1 for q in questions if q["type"] == "complex")
        print(f"{data['subject']:<18} {len(questions):>3} soal ({complex_count} kompleks) "
              f"{data['duration_minutes']} menit · sebaran kunci PG: {dict(sorted(keys.items()))}")
        sections.append({"subject": data["subject"], "duration_minutes": data["duration_minutes"], "questions": questions})

    if problems:
        print("\nMASALAH:\n  " + "\n  ".join(problems))
        sys.exit(1)

    return {"tryout": meta, "sections": sections}


if __name__ == "__main__":
    src, out = Path(sys.argv[1]), Path(sys.argv[2])
    meta = json.loads((src / "meta.json").read_text(encoding="utf-8"))
    pack = build(src, meta)
    out.write_text(json.dumps(pack, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    total = sum(len(s["questions"]) for s in pack["sections"])
    print(f"\nTertulis {out} · {len(pack['sections'])} mapel · {total} soal")
