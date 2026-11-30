import csv
import json
import re
import io
import subprocess
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "public/source.json"

data = json.loads(SOURCE.read_text())
url = data["sourceUrl"].split("/edit")[0]
url += "/gviz/tq?tqx=out:csv&gid=197983413&headers=0"

content = subprocess.check_output([
    "curl", "-fsSL",
    "--connect-timeout", "15",
    "--max-time", "90",
    "--retry", "2", url
]).decode("utf-8-sig")

rows = list(csv.reader(io.StringIO(content)))

assert len(rows) > 4000, "Некорректная выгрузка"

def normalize(s):
    s = unicodedata.normalize("NFKC", s).strip()
    s = re.sub(r"\.{3,}", "…", s)
    return s.rstrip("。")

existing = {
    normalize(r["zh"]) for r in data["clean"]
}


pattern = re.compile(
    r"^([\u3400-\u9fff….]+)\s*[—–-]?\s*"
    r"\(?([a-zA-Z\u00C0-\u024F]"
    r"[a-zA-Z\u00C0-\u024F\u0300-\u036f'’ …. -]*?)\)?"
    r"\s*(?:[—–-]|\t|означает)\s*(.+)$"
)

candidates = {}

for row_number, row in enumerate(rows, 1):
    for col_number, cell in enumerate(row, 1):
        for line in cell.splitlines():
            line = line.strip().lstrip("🔑• ").strip()
            match = pattern.match(line)
            if not match:
                continue

            zh, py, ru = match.groups()
            zh = normalize(zh)
            py = py.strip().lower()
            ru = ru.split("\t")[0].strip()

            if not py or not re.search("[а-яА-ЯёЁ]", ru):
                continue

            if zh in existing:
                continue

            candidates.setdefault(zh, {
                "zh": zh,
                "py": py,
                "ru": ru,
                "row": row_number,
                "col": col_number
            })

print("Строк Google Sheets:", len(rows))
print("Текущий словарь:", len(data["clean"]))
print("Кандидатов на импорт:", len(candidates))

for r in list(candidates.values())[:40]:
    print(r["zh"], "|", r["py"], "|", r["ru"])

print("\nТЕСТОВЫЙ РЕЖИМ: словарь не изменён")

output = Path("/tmp/chinese-import-candidates.json")
output.write_text(
    json.dumps(
        list(candidates.values()),
        ensure_ascii=False,
        indent=2
    ),
    encoding="utf-8"
)
print("Кандидаты сохранены:", output)
