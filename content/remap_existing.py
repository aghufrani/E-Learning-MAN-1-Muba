import json, os, shutil

BASE = r"C:\Users\Azzam\.gemini\antigravity\scratch\lms-mapel-ai\content"
OLD_FINAL = os.path.join(BASE, "final")
NEW_FINAL = os.path.join(BASE, "final_atp")
NEW_RAW = os.path.join(BASE, "raw_atp")
os.makedirs(NEW_FINAL, exist_ok=True)
os.makedirs(NEW_RAW, exist_ok=True)

# 8 modul yang topiknya 100% identik dengan ATP baru (remap ID, semester, urutan, qid)
REMAPS = [
    ("FK10-M01", dict(id="FK10-M01", course="FK10", sem=1, order=1, title="Konsep Fikih dan Sejarah Perkembangannya", cp="Fikih (Fase E - SMT 1)", book="Erlangga Fikih MA Kelas X")),
    ("FK10-M02", dict(id="FK10-M02", course="FK10", sem=1, order=2, title="Ketentuan Pemulasaraan Jenazah (Fardlu Kifayah)", cp="Fikih Ibadah (Fase E - SMT 1)", book="Erlangga Fikih MA Kelas X")),
    ("FK10-M05", dict(id="FK10-M06", course="FK10", sem=1, order=6, title="Ketentuan Ibadah Haji dan Umrah beserta Problematikanya", cp="Fikih Ibadah (Fase E - SMT 1)", book="Erlangga Fikih MA Kelas X")),
    ("AA10-M01", dict(id="AA10-M01", course="AA10", sem=1, order=1, title="Sifat Wajib, Mustahil (Nafsiyah, Salbiyah, Ma'ani, Ma'nawiyah), dan Sifat Jaiz Allah Swt.", cp="Akidah (Fase E - SMT 1)", book="Erlangga Akidah Akhlak MA Kelas X")),
    ("AA10-M07", dict(id="AA10-M05", course="AA10", sem=2, order=1, title="Pemahaman Islam Wasathiyah (Moderasi Beragama dalam Akidah dan Muamalah)", cp="Akidah (Fase E - SMT 2)", book="Erlangga Akidah Akhlak MA Kelas X")),
    ("AA12-M01", dict(id="AA12-M01", course="AA12", sem=1, order=1, title="Mengimplementasikan 7 Asmaul Husna (al-Afuww, al-Rozaq, al-Malik, al-Hasib, al-Hadi, al-Khalik, al-Hakim)", cp="Akidah (Fase F - SMT 1)", book="Erlangga Akidah Akhlak MA Kelas XII")),
    ("AA12-M04", dict(id="AA12-M02", course="AA12", sem=1, order=2, title="Sikap Tasamuh, Musawah, Tawasuth, dan Ukhuwah", cp="Akhlak (Fase F - SMT 1)", book="Erlangga Akidah Akhlak MA Kelas XII")),
    ("AA11-M03", dict(id="AA12-M06", course="AA12", sem=2, order=1, title="Dalil dan Fakta Kematian, Husnul Khatimah, Su'ul Khatimah, dan Alam Barzah", cp="Akidah (Fase F - SMT 2)", book="Erlangga Akidah Akhlak MA Kelas XII")),
]

for old_id, new_meta in REMAPS:
    src = os.path.join(OLD_FINAL, f"{old_id}.json")
    dst = os.path.join(NEW_FINAL, f"{new_meta['id']}.json")
    d = json.load(open(src, encoding="utf-8"))
    d["meta"] = new_meta
    for i, q in enumerate(d["pretest"], 1):
        q["qid"] = f"{new_meta['id']}-P{i:02d}"
    for i, q in enumerate(d["finalTest"], 1):
        q["qid"] = f"{new_meta['id']}-T{i:02d}"
    with open(dst, "w", encoding="utf-8") as f:
        json.dump(d, f, ensure_ascii=False, indent=1)
    print(f"REMAPPED {old_id} -> {new_meta['id']} ({new_meta['course']} S{new_meta['sem']} #{new_meta['order']})")
