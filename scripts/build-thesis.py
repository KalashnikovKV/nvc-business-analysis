#!/usr/bin/env python3
"""Собрать пояснительную записку бакалаврского проекта (Рекомендации 2026/27).

Разделы — thesis/*.md на английском. Приложения с диаграммами, сравнением аналогов и бэклогом
генерируются из английского блока BA (en/), чтобы у них был один источник. Источники —
references.json блока BA плюс thesis/references-extra.json; в список попадают только те,
на которые есть ссылки в тексте записки.

    python3 scripts/build-thesis.py

Результат: thesis/Kalashnikov_Kirill_Bachelor_Project.docx и .pdf; превью — .build/thesis-preview.pdf.
DOCX рисует scripts/build-docx.mjs, PDF — LibreOffice, как и для блока BA.
"""

import html
import importlib.util
import json
import re
import shutil
import subprocess
import tempfile
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
_spec = importlib.util.spec_from_file_location("build_ba", ROOT / "scripts" / "build-ba.py")
if _spec is None or _spec.loader is None:
    raise SystemExit("Не найден scripts/build-ba.py")
ba = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(ba)

THESIS = ROOT / "thesis"
DIAGRAMS = THESIS / "diagrams"
OUT = THESIS / "Kalashnikov_Kirill_Bachelor_Project.docx"
PDF = THESIS / "Kalashnikov_Kirill_Bachelor_Project.pdf"
EN = ROOT / "en"

# Порядок частей — Рекомендации, табл. 3.1. Приложения — в порядке первой ссылки в тексте (п. 7.9).
SECTIONS = [
    "00a-abbreviations.md",
    "00-introduction.md",
    "01-analytical-part.md",
    "02-system-requirements.md",
    "03-technical-implementation.md",
    "04-retrospective.md",
    "05-conclusion.md",
    "06-references.md",  # генерируется
    "06a-appendices.md",  # лист APPENDICES перед приложениями (Рекомендации, п. 7.4)
    "07-appendix-1-diagrams.md",  # генерируется из en/05
    "08-appendix-2-analogs.md",  # генерируется из en/01, табл. 1.3
    "09-appendix-3-requirement-tables.md",
    "10-appendix-4-backlog.md",  # генерируется из en/04
    "11-appendix-5-user-guide.md",
    "12-appendix-6-criteria-checklists.md",
    "13-appendix-7-database-schema.md",
    "14-appendix-8-statements.md",  # заявления — последнее приложение (Рекомендации, прил. 4)
]

# Титульный лист — Рекомендации, прил. 1 (по образцу прил. 1, п. 1.4 Правил ЕГУ): строки по центру,
# номер страницы не ставится. Строка: текст, полужирный, выравнивание, отступ после (twips).
TITLE = [
    ("EUROPEAN HUMANITIES UNIVERSITY", False, "center", 0),
    ("Academic Department of Informatics", False, "center", 0),
    ("Informatics", False, "center", 1400),
    ("KIRILL KALASHNIKOV", False, "center", 0),
    ("5th year student", False, "center", 1800),
    ("A SYSTEM FOR CREATING 3D GAME MAPS FROM VIDEO", False, "center", 1400),
    ("BACHELOR PROJECT", True, "center", 2400),
    ("Supervisor: Assoc. Prof., Cand. Sc. (Eng.) Sergey Avdeychik", False, "center", 3000),
    ("Vilnius, 2027", False, "center", 0),
]

# Декларация — Рекомендации, прил. 3 (текст прил. 5, п. 5.2 Правил ЕГУ), сразу после титула.
DECLARATION = {
    "heading": "Declaration of authenticity of the bachelor project",
    "author": "Kirill Kalashnikov",
    "authorLabel": "(name of the author)",
    "title": "A System for Creating 3D Game Maps from Video",
    "titleLabel": "(title of the final project in English)",
    "body": "I confirm that this bachelor project is the result of my own original work. The project does not contain "
    "any violations listed in the “Regulation on the Independence of Written and Creative Work at the European "
    "Humanities University”. I certify that I have read this Regulation, including the consequences that may result "
    "from the discovery of violations of academic ethics by me. Also, neither the entire project nor any part of it "
    "has been submitted to any other higher education institution as a thesis, academic paper, or final project.",
    "sign": "(author’s signature)",
}

# Аннотация и резюме — Рекомендации, раздел 2 и прил. 2: до 2000 знаков каждое, 3–5 ключевых слов
# строчными курсивом. В содержание и объём не входят.
ABSTRACT = {
    "heading": "ABSTRACT",
    "author": "Kirill Kalashnikov",
    "title": "A System for Creating 3D Game Maps from Video",
    "keywordsLabel": "Keywords",
    "keywords": "lidar capture, game level, collision mesh, depth fusion, walk check",
    "text": [
        "The object of the project is the process of creating a game level from a real place, from capture to the "
        "first check in a game engine. The subject is the part of this process that can be automated, namely checking "
        "the capture, building a map with a separate collision mesh, checking walkability in the browser and "
        "delivering a package for game engines. The goal is to shorten the path from capturing a real area to a "
        "walkable level to one walk-around with a phone, without manual geometry fixing.",
        "The objectives were to analyse the current path and nine analogs, to define measurable requirements, to build "
        "the capture app, the build pipeline, the job service and the web client, to deploy them to the cloud with "
        "CI/CD and a documented API, and to verify the result on reference captures. The requirements were gathered "
        "by document analysis, a literature review and benchmarking. The solution consists of an iPhone app (Expo, "
        "ARKit, LiDAR), a Python pipeline with Open3D depth fusion, a FastAPI service with PostgreSQL and RabbitMQ, "
        "and a React and three.js web client, deployed in Microsoft Azure.",
        "The service works on real captures. A real reference capture gives a walkable map of about 10,000 "
        "triangles with a collision mesh of a quarter of that size in 10 to 15 seconds, and two unsuitable variants "
        "made from it are rejected with a reason. A usability test with real users is the next step.",
    ],
}
RESUME = {
    "heading": "РЕЗЮМЕ",
    "author": "Кирилл Калашников",
    "title": "Система создания игровых 3D-карт по видеозаписи",
    "keywordsLabel": "Ключевые слова",
    "keywords": "съёмка lidar, игровой уровень, опора для персонажа, слияние глубины, проверка ходьбой",
    "text": [
        "Объектом проекта является процесс создания игрового уровня по реальному месту, от съёмки до первой проверки "
        "в игровом движке. Предмет проекта составляет та часть процесса, которую можно автоматизировать: проверка "
        "съёмки, сборка карты с отдельной опорой для персонажа, проверка проходимости в браузере и выдача пакета "
        "для движков. Цель проекта состоит в том, чтобы сократить путь от съёмки реального участка до проходимого "
        "уровня до одного обхода телефоном без ручной доводки геометрии.",
        "Основные задачи: проанализировать нынешний путь и девять аналогов, задать измеримые требования, создать "
        "приложение съёмки, конвейер сборки, сервис заданий и веб-клиент, развернуть их в облаке с CI/CD и "
        "документированным API, проверить результат на эталонных съёмках. Требования собраны анализом документов, "
        "обзором литературы и сравнением аналогов. Решение включает приложение для iPhone (Expo, ARKit, LiDAR), "
        "конвейер на Python со слиянием глубины в Open3D, сервис на FastAPI с PostgreSQL и RabbitMQ и веб-клиент на "
        "React и three.js; система развёрнута в Microsoft Azure.",
        "Сервис работает на реальных съёмках. Реальная эталонная съёмка даёт проходимую карту около 10 000 "
        "треугольников с опорой в четверть этого объёма за 10–15 секунд, а два непригодных варианта, сделанных из "
        "неё, отклоняются с причиной. Следующий шаг — проверка удобства на реальных пользователях.",
    ],
}

LABELS = {"toc": "CONTENTS", "table": "Table", "figure": "Image",
          "appendix": "Appendix", "appendixUpper": "APPENDIX", "lang": "en-GB"}


# --- Источники ---------------------------------------------------------------

def load_refs() -> dict:
    refs = ba.load_refs()
    for r in json.loads((THESIS / "references-extra.json").read_text()):
        if r["key"] in refs:
            raise SystemExit(f"Ключ {r['key']} уже есть в references.json")
        refs[r["key"]] = r
    return refs


def cited_keys() -> list[str]:
    keys: list[str] = []
    for src in SECTIONS:
        path = THESIS / src
        if src == "06-references.md" or not path.is_file():
            continue
        for m in ba.CITE.finditer(path.read_text()):
            for key in ba.cite_keys(m):
                if key not in keys:
                    keys.append(key)
    return keys


def build_references(refs: dict) -> list[str]:
    keys = cited_keys()
    unknown = [k for k in keys if k not in refs]
    if unknown:
        raise SystemExit(f"Нет источников в references.json: {unknown}")
    entries = sorted((refs[k]["bib"] for k in keys), key=ba.bib_sort_key)
    linked = [re.sub(r"(https?://\S+?)(\.?)$", r"<\1>\2", e) for e in entries]
    # Без номеров, с висячим отступом 1,25 см (Рекомендации, прил. 5): build-docx.mjs оформляет
    # абзацы после метки <!-- bibliography --> как записи списка.
    out = ["# References", "", "<!-- bibliography -->", ""]
    for entry in linked:
        out += [entry, ""]
    (THESIS / "06-references.md").write_text("\n".join(out))
    print("references:", len(entries))
    return keys


# --- Приложения из блока BA ---------------------------------------------------

def build_appendices() -> None:
    # Приложение 1: диаграммы BA в полном размере; «Image A.2.N» → «Image A.1.N».
    text = (EN / "05-appendix-b-diagrams.md").read_text()
    text = text.replace("# Appendix 2. Diagrams", "# Appendix 1. Diagrams")
    text = re.sub(r"\bA\.2\.(\d+)", r"A.1.\1", text)
    # Условия отказа — табл. 2.10 в бизнес-анализе и табл. 2.4 в записке (диаграмма TO-BE ссылается на них).
    text = text.replace("Table 2.10", "Table 2.4")
    # Высокие блок-схемы (AS-IS, TO-BE, деятельность UC-1): крупнее шрифт и плотнее узлы, иначе на листе A4
    # надписи выходят в 3–5 пт.
    text = re.sub(r"```mermaid\n(flowchart T[BD]\n)",
                  "```mermaid\n%%{init: {\"themeVariables\": {\"fontSize\": \"22px\"}, "
                  "\"flowchart\": {\"rankSpacing\": 32, \"nodeSpacing\": 30, "
                  "\"subGraphTitleMargin\": {\"top\": 8, \"bottom\": 16}}}}%%\n\\1", text)
    # The diagrams show the process agreed before development; the one that changed is marked
    # under its own picture, so the other diagrams keep their full size.
    caption = 'Image A.1.6. System sequence diagram of UC-2 "Check the map in the browser"\n'
    if caption not in text:
        raise SystemExit("В приложении 1 не найдена подпись A.1.6")
    text = text.replace(caption, caption + (
        "\nThe diagram shows the sign-in by a one-time link as it was agreed before development. The product "
        "signs a computer in with a QR code that the phone approves (Table 4.2).\n"))
    (THESIS / "07-appendix-1-diagrams.md").write_text(text)

    # Приложение 2: таблица сравнения аналогов больше 2/3 страницы — в приложение (п. 4.3).
    analysis = (EN / "01-analytical-part.md").read_text()
    block = re.search(r"<!-- landscape -->\n(.*?)<!-- /landscape -->", analysis, flags=re.DOTALL)
    if not block:
        raise SystemExit("В en/01 не найдена таблица 1.3")
    body = block.group(1).replace("Table 1.3. Comparison of analogs by criteria", "Table A.2.1. Comparison of analogs by criteria")
    # Заголовок и вводный абзац — на том же альбомном листе, что и таблица: иначе книжный лист почти пуст.
    (THESIS / "08-appendix-2-analogs.md").write_text(
        "<!-- landscape -->\n# Appendix 2. Comparison of analogs\n\n"
        "The criteria follow the losses of the current process (Table 1.1). The analogs are assessed from public "
        "descriptions and documentation; the NVC Maps column shows the values reached by the released product "
        "(section 4).\n\n" + body.lstrip("\n").replace("NVC Maps (target, planned)", "NVC Maps (released)")
        + "<!-- /landscape -->\n")

    # Приложение 3: таблицы большого объёма из главы 2 BA — стейкхолдеры, NFR, риски (п. 4.5).
    requirements = (EN / "02-system-requirements.md").read_text()
    parts = ["# Appendix 3. Requirement tables", "",
             "The tables are summarised in sections 2.2, 2.7 and 2.9.", ""]
    for old, new in (("Table 2.3. ", "Table A.3.1. "), ("Table 2.16. ", "Table A.3.2. "), ("Table 2.18. ", "Table A.3.3. ")):
        table = re.search(rf"^{re.escape(old)}.*?\n\n(?:\|.*\n)+", requirements, flags=re.MULTILINE)
        if not table:
            raise SystemExit(f"В en/02 не найдена {old.strip()}")
        parts += [table.group(0).replace(old, new).rstrip("\n"), ""]
    parts += ["Probability and impact: H — high, M — medium, L — low.", ""]
    (THESIS / "09-appendix-3-requirement-tables.md").write_text("\n".join(parts))

    # Приложение 4: полный бэклог; «Table A.1.1» → «Table A.4.1».
    backlog = (EN / "04-appendix-a-backlog.md").read_text()
    backlog = backlog.replace("# Appendix 1. Backlog", "# Appendix 4. Backlog").replace("A.1.1", "A.4.1")
    # The rejection conditions are Table 2.10 in the business analysis and Table 2.4 here.
    backlog = backlog.replace("Table 2.10", "Table 2.4")
    backlog = backlog.replace(
        "\n\n", "\n\nThe backlog as agreed before development; the changes made during development are in Table 4.2.\n\n", 1)
    (THESIS / "10-appendix-4-backlog.md").write_text(backlog)


# --- Диаграммы главы 3 --------------------------------------------------------

def build_diagrams() -> None:
    for mmd in sorted(DIAGRAMS.glob("*.mmd")):
        png = ba.render_mermaid(mmd.read_text())
        shutil.copyfile(png, mmd.with_suffix(".png"))
    for src in SECTIONS:
        for code in re.findall(r"```mermaid\n(.*?)```\n", (THESIS / src).read_text(), flags=re.DOTALL):
            ba.render_mermaid(code)


# --- DOCX и PDF ---------------------------------------------------------------

def headings() -> list[tuple[int, str, str]]:
    out = []
    for src in SECTIONS:
        in_code = False
        for line in (THESIS / src).read_text().splitlines():
            if line.startswith("```"):
                in_code = not in_code
            m = re.match(r"^(#{1,2}) (.+)$", line)
            if m and not in_code:
                text = re.sub(r"\\(.)", r"\1", m.group(2)).replace("**", "")
                level = len(m.group(1))
                appendix = re.match(r"^Appendix (\d+)\. (.+)$", text)
                if appendix:
                    upper = f"APPENDIX {appendix.group(1)}"
                    out.append((1, f"{upper}. {appendix.group(2)}", upper))
                else:
                    shown = text.upper() if level == 1 else text
                    out.append((level, shown, shown))
    return out


def printed_pages(pdf: Path, heads: list[tuple[int, str, str]]) -> list[int]:
    """Номера страниц для содержания. Декларация стоит после титула, но в нумерацию не входит
    (Правила ЕГУ, п. 2.2), поэтому напечатанный номер на 1 меньше номера листа в PDF."""
    return [page - 1 for page in ba.heading_pages(pdf, heads, LABELS["toc"])]


def build_docx(refs: dict) -> None:
    if not ba.SOFFICE.is_file():
        raise SystemExit("Нужен LibreOffice: brew install --cask libreoffice")
    ba.CACHE.mkdir(exist_ok=True)
    spec = ba.CACHE / "thesis-input.json"
    spec.write_text(json.dumps({
        "root": str(ROOT), "dir": str(THESIS), "out": str(OUT), "sections": SECTIONS,
        "titleLines": TITLE, "labels": LABELS, "linkColor": "000000", "annotation": [ABSTRACT, RESUME], "declaration": DECLARATION,
        "author": "Kirill Kalashnikov", "docTitle": "A System for Creating 3D Game Maps from Video",
        "refs": list(refs.values()),
    }, ensure_ascii=False))
    subprocess.run(["node", str(ROOT / "scripts" / "build-docx.mjs"), str(spec)], check=True)

    heads = headings()
    with tempfile.TemporaryDirectory(prefix="nvc-thesis-") as tmp:
        folder = Path(tmp)
        ba.fill_toc(OUT, heads, ["00"] * len(heads))
        pages = printed_pages(ba.docx_to_pdf(OUT, folder), heads)
        ba.fill_toc(OUT, heads, pages)
        check = printed_pages(ba.docx_to_pdf(OUT, folder), heads)
        if check != pages:
            ba.fill_toc(OUT, heads, check)
        preview = ba.docx_to_pdf(OUT, folder)
        shutil.copyfile(preview, ba.CACHE / "thesis-preview.pdf")
        shutil.copyfile(preview, PDF)
    print("docx:", OUT.name, OUT.stat().st_size, "· pdf:", PDF.name)


def volume() -> None:
    """Объём основного текста (Введение — Заключение): норма 20–30 листов и 36 000–54 000 знаков с пробелами
    (Рекомендации, п. 6.1). Знаки считаются по DOCX: текст абзацев, таблиц и подписей; сноски — отдельно."""
    pages = ba.pdf_pages(PDF)
    starts = [re.sub(r"^\d+\s*", "", p.strip()) for p in pages]
    start = next(i for i, s in enumerate(starts) if s.startswith("INTRODUCTION"))
    end = next(i for i, s in enumerate(starts) if i > start and s.startswith("REFERENCES"))
    with zipfile.ZipFile(OUT) as z:
        doc = z.read("word/document.xml").decode()
        notes_xml = z.read("word/footnotes.xml").decode()
    # Текст из XML: сущности (&amp;, &quot;) — один знак, как в документе.
    words = lambda xml: html.unescape("".join(re.findall(r"<w:t(?: [^>]*)?>([^<]*)</w:t>", xml)))
    paras = re.findall(r"<w:p[ >].*?</w:p>", doc, flags=re.DOTALL)
    first = next(i for i, p in enumerate(paras) if words(p).strip() == "INTRODUCTION")
    last = next(i for i, p in enumerate(paras) if i > first and words(p).strip() == "REFERENCES")
    body = paras[first:last]
    notes = {m.group(1): words(m.group(2)).strip() for m in re.finditer(
        r'<w:footnote [^>]*w:id="(\d+)"[^>]*>(.*?)</w:footnote>', notes_xml, flags=re.DOTALL)}
    refs = [r for p in body for r in re.findall(r'<w:footnoteReference w:id="(\d+)"', p)]
    text = sum(len(words(p)) for p in body)
    with_notes = text + sum(len(notes[r]) for r in refs)
    # Лист PDF j (с 1) — это напечатанная страница j − 1: декларация в нумерацию не входит.
    print(f"основной текст: страницы {start}–{end - 1} ({end - start} стр.), {text} знаков с пробелами "
          f"без сносок, {with_notes} со сносками")


if __name__ == "__main__":
    all_refs = load_refs()
    build_appendices()
    used = build_references(all_refs)
    build_diagrams()
    build_docx({k: all_refs[k] for k in used})
    volume()
