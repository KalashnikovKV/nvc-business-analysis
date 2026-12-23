<div align="center">

<img src=".github/assets/banner.svg" alt="Бизнес-анализ NVC Maps: зачем нужен продукт и что должен уметь пользователь" width="100%">

[![CI](https://github.com/KalashnikovKV/nvc-business-analysis/actions/workflows/ci.yml/badge.svg)](https://github.com/KalashnikovKV/nvc-business-analysis/actions/workflows/ci.yml)
![Markdown](https://img.shields.io/badge/-Markdown-000000?logo=markdown&logoColor=white)
![языки: RU · EN](https://img.shields.io/badge/%D1%8F%D0%B7%D1%8B%D0%BA%D0%B8-RU%20%C2%B7%20EN-0f766e)
![формат: DOCX · PDF](https://img.shields.io/badge/%D1%84%D0%BE%D1%80%D0%BC%D0%B0%D1%82-DOCX%20%C2%B7%20PDF-2b579a)
![ссылки: Chicago 16](https://img.shields.io/badge/%D1%81%D1%81%D1%8B%D0%BB%D0%BA%D0%B8-Chicago%2016-8b0000)
![схемы: Mermaid](https://img.shields.io/badge/%D1%81%D1%85%D0%B5%D0%BC%D1%8B-Mermaid-ff3670?logo=mermaid&logoColor=white)
![сборка: Python · Node.js](https://img.shields.io/badge/%D1%81%D0%B1%D0%BE%D1%80%D0%BA%D0%B0-Python%20%C2%B7%20Node.js-3776ab?logo=python&logoColor=white)
<br>
![KPI: 4](https://img.shields.io/badge/KPI-4-00bfa5)
![эпики: 6](https://img.shields.io/badge/%D1%8D%D0%BF%D0%B8%D0%BA%D0%B8-6-00bfa5)
![истории: 20](https://img.shields.io/badge/%D0%B8%D1%81%D1%82%D0%BE%D1%80%D0%B8%D0%B8-20-00bfa5)
![NFR: 10](https://img.shields.io/badge/NFR-10-00bfa5)
![риски: 7](https://img.shields.io/badge/%D1%80%D0%B8%D1%81%D0%BA%D0%B8-7-00bfa5)
![источники: 33](https://img.shields.io/badge/%D0%B8%D1%81%D1%82%D0%BE%D1%87%D0%BD%D0%B8%D0%BA%D0%B8-33-00bfa5)

**[🎯 Продукт](#produkt) · [🔄 AS-IS → TO-BE](#as-is-to-be) · [📈 Цели и KPI](#kpi) · [📚 Разделы](#razdely) · [📥 Готовые файлы](#gotovye-faily) · [🛠️ Сборка](#sborka) · [🔗 Репозитории](#repozitorii)**

</div>

<a id="produkt"></a>

## 🎯 Продукт

**Продукт:** система создания игровых 3D-карт по видеозаписи\
**English:** A System for Creating 3D Game Maps from Video

> NVC Maps превращает короткое видео реального места в игровой уровень. Человек обходит небольшой участок с iPhone, а сервис сам собирает карту, по которой персонаж может ходить, проверяет её в браузере и отдаёт файлом для любого движка. Плохая съёмка получает честный отказ с причиной, а не кривую карту.
>
> — видение продукта, [раздел 2.1](02-system-requirements.md)

Документ отвечает на два вопроса: зачем нужен продукт и что должен уметь пользователь. Его читают владелец продукта и команда. Как это устроено внутри — пороги, тестовые случаи, контракт API и поставка — описано в ТЗ.

> [!IMPORTANT]
> Пакет согласован с [ТЗ](../diplom-docs-2026-09-27/explain/tz-sistema-igrovyh-3d-kart.md), разделы 9–10, и с [Blueprint](../diplom-docs-2026-09-27/explain/blueprint-pipeline-3d-kart.md). При расхождении главным считается ТЗ.

<a id="as-is-to-be"></a>

## 🔄 AS-IS → TO-BE

Сегодня готового пути «снял место — получил уровень» нет: человек собирает его сам из сканера, Blender и движка, а брак съёмки находит только в самом конце. NVC Maps убирает ручные шаги 3–4 и позднюю проверку 5.

```mermaid
flowchart TB
    subgraph asis["😩 AS-IS: сейчас, вручную"]
        direction LR
        a1["📱 1. Снять место<br/>в сканере"] --> a2["📤 2. Выгрузить<br/>плотную модель"] --> a3["🧹 3. Почистить<br/>и упростить в Blender"] --> a4["🧱 4. Сделать опору<br/>руками"] --> a5["🎮 5. Импорт в движок<br/>и проход"]
        a5 -. "шаг 6: брак найден в конце,<br/>всё сначала" .-> a1
    end
    subgraph tobe["✨ TO-BE: с NVC Maps"]
        direction LR
        b1["📱 Обойти участок<br/>за 10–30 с"] --> b2["✅ Проверка записи<br/>на телефоне"] --> b3["⚙️ Сервер собирает<br/>модель, опору и отчёт"] --> b4["🚶 Ходьба по карте<br/>в браузере"] --> b5["📦 Пакет<br/>для движка"]
        b2 -. "переснять:<br/>понятная причина" .-> b1
    end
    asis ==> tobe
```

<sub>Шаги и потери — [глава 1](01-analytical-part.md), табл. 1.1; диаграммы активности AS-IS и TO-BE — [приложение 2](05-appendix-b-diagrams.md), рис. П.2.1 и П.2.2.</sub>

<a id="kpi"></a>

## 📈 Цели и KPI

| | KPI | Сейчас | Цель |
| --- | --- | --- | --- |
| 🧱 | **KPI-1.** Проходимый уровень без ручной доводки | 0% | 100% на эталонных съёмках |
| ⏱️ | **KPI-2.** От отправки съёмки до первой проверки ходьбой | 2–4 ч | ≤ 15 мин |
| 🚫 | **KPI-3.** Непригодная съёмка получает отказ с причиной | 0% | 100% на эталонных съёмках |
| 🪶 | **KPI-4.** Вес карты | сотни тысяч треугольников | видимая модель ≤ 50 000 треугольников, опора ≤ 25% от неё |

<sub>Базовые значения, источники и способ измерения — [раздел 2.1](02-system-requirements.md), табл. 2.2.</sub>

Каждая бизнес-цель ведёт к эпикам, а эпики — к историям [бэклога](04-appendix-a-backlog.md):

```mermaid
mindmap
  root((🎯 NVC Maps))
    🧱 BG-1. Без ручной доводки
      ⚙️ E3. Сборка, отчёт и качество
      🚶 E4. Проверка ходьбой в браузере
      📦 E5. Пакет для движка
    ⏱️ BG-2. Быстрее до проверки
      📤 E2. Отправка и задания
      🚶 E4. Проверка ходьбой в браузере
      🛠️ E6. Ведение сервиса
    🚫 BG-3. Честный отказ
      📱 E1. Съёмка и проверка записи
      ⚙️ E3. Сборка, отчёт и качество
    🪶 BG-4. Игровой бюджет
      ⚙️ E3. Сборка, отчёт и качество
      📦 E5. Пакет для движка
```

<sub>Трассировка «цель → эпик → история» — [раздел 2.5](02-system-requirements.md).</sub>

<details>
<summary><b>🖼️ Макеты ключевых историй (рис. 2.1)</b></summary>

<br>

<img src="wireframes/shots/key-stories.png" alt="Макеты ключевых историй: проверка записи, мои задания, отчёт, ходьба по карте" width="100%">

</details>

<a id="razdely"></a>

## 📚 Разделы

| | Раздел | Файл |
| --- | --- | --- |
| 📖 | Введение: проблема, цель и задачи, объект и предмет, методы | [00-introduction.md](00-introduction.md) |
| 🔤 | Список сокращений | [00a-abbreviations.md](00a-abbreviations.md) |
| 🔍 | Глава 1. Аналитическая часть: AS-IS и TO-BE, источники, аналоги, выводы | [01-analytical-part.md](01-analytical-part.md) |
| 📋 | Глава 2. Требования: видение и KPI, стейкхолдеры, границы, концепция, истории, сценарии, NFR, право, риски | [02-system-requirements.md](02-system-requirements.md) |
| 📚 | Список источников и литературы (Chicago, генерируется из `references.json`) | [03-references.md](03-references.md) |
| 🗂️ | Приложение 1. Бэклог (генерируется из 2.5) | [04-appendix-a-backlog.md](04-appendix-a-backlog.md) |
| 📊 | Приложение 2. Диаграммы | [05-appendix-b-diagrams.md](05-appendix-b-diagrams.md) |
| ✍️ | Заявления: ИИ, вклад, согласие организации | [06-statements.md](06-statements.md) |

> [!TIP]
> Как пакет делит вопросы «зачем?», «что?» и «как?» между BRD, PRD и ТЗ — в [BA-METHOD.md](BA-METHOD.md).

<a id="gotovye-faily"></a>

## 📥 Готовые файлы

| | Что | Где |
| --- | --- | --- |
| 🎤 | Презентация для защиты на английском: титул и 8 слайдов | [wireframes/deck.html](wireframes/deck.html) · [PowerPoint](wireframes/NVC-Maps-defense.pptx) |
| 🇬🇧 | Английская версия для эксперта (те же разделы) | [en/](en/) · [DOCX](wireframes/BA_Kalashnikov_Kirill.docx) · [PDF](wireframes/BA_Kalashnikov_Kirill.pdf) |
| 📄 | Весь анализ одним файлом | [NVC-Maps-бизнес-анализ.md](NVC-Maps-бизнес-анализ.md) · [PDF](wireframes/NVC-Maps-бизнес-анализ.pdf) · [DOCX](wireframes/BA_Kalashnikov_Kirill_RU.docx) |
| 🎓 | Пояснительная записка бакалаврского проекта (EN, по «Рекомендациям по оформлению» 2026/27) | [thesis/](thesis/) · [PDF](thesis/Kalashnikov_Kirill_Bachelor_Project.pdf) · [DOCX](thesis/Kalashnikov_Kirill_Bachelor_Project.docx) |

<a id="sborka"></a>

## 🛠️ Сборка

```bash
python3 scripts/build-ba.py          # источники, приложение 1, сводный файл, презентация, DOCX и PDF
python3 scripts/build-thesis.py      # пояснительная записка: thesis/*.md → DOCX и PDF
```

```mermaid
flowchart LR
    subgraph hand["✍️ Пишутся руками"]
        direction LR
        md["00–06 *.md<br/>и перевод en/"]
        refs["references.json"]
        sl["scripts/slides.py"]
        th["thesis/*.md"]
    end
    ba{{"🐍 build-ba.py"}}
    bt{{"🐍 build-thesis.py"}}
    hand --> ba & bt
    ba --> o1["📚 источники · 🗂️ бэклог<br/>📄 сводный файл"]
    ba --> o2["📝 DOCX и PDF<br/>на двух языках"]
    ba --> o3["🎤 deck.html<br/>и PowerPoint"]
    bt --> o4["🎓 записка:<br/>DOCX и PDF"]
```

Нужны Python, Node.js (`npm install`, mermaid-cli через npx), Google Chrome, LibreOffice и poppler.

<details>
<summary><b>✅ Проверка Markdown, как в CI</b></summary>

<br>

```bash
npx markdownlint "**/*.md" --ignore node_modules --config .markdownlint.json
```

CI ещё проверяет, что все обязательные файлы пакета на месте и README ссылается на разделы.

</details>

<a id="repozitorii"></a>

## 🔗 Репозитории

| | Репозиторий | Что делает |
| --- | --- | --- |
| 📱 | [nvc-capture](https://github.com/KalashnikovKV/nvc-capture) | Съёмка на iPhone и проверка записи |
| ⚙️ | [neuralVideoCartography](https://github.com/KalashnikovKV/neuralVideoCartography) | Сборка карты и сервис: загрузка, задания, статус |
| 🌐 | [nvc-walk](https://github.com/KalashnikovKV/nvc-walk) | Веб-клиент: отчёт, ходьба по карте, пакет |

<br>

<div align="center">
<sub><b>NVC Maps</b> · <a href="https://github.com/KalashnikovKV/nvc-capture">📱 nvc-capture</a> · <a href="https://github.com/KalashnikovKV/neuralVideoCartography">⚙️ neuralVideoCartography</a> · <a href="https://github.com/KalashnikovKV/nvc-walk">🌐 nvc-walk</a> · <b>📊 бизнес-анализ</b></sub>
</div>
