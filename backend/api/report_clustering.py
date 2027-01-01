"""
Report clustering, section synthesis, and grounding helpers.

Transforms cleaned logbook entries into cohesive 5-7 week blocks,
categorised skills across at least 4 domains, categorised tools with usage lines,
professional challenges/solutions prose, and properly composed institutional sections.
"""
from __future__ import annotations

import re
from html import escape, unescape
from typing import Any, Dict, List, Tuple
from .logbook_cleaner import clean_ocr_suspicious_text


def to_title_case_name(name: str) -> str:
    """Converts ALL-CAPS organisation names to proper title case (e.g. 'HYPERSENCE TECHNOLOGY' -> 'Hypersence Technology')."""
    raw = (name or "").strip()
    if not raw:
        return "The organisation"
    if raw.isupper() or raw.islower():
        words = raw.split()
        return " ".join(w.capitalize() if w.lower() not in {"and", "of", "the", "for", "in", "at"} else w.lower() for w in words)
    return raw


def clean_address_spacing(addr: str) -> str:
    """Clean missing spaces in addresses like 12Moshood -> 12 Moshood, Street,Omitoro -> Street, Omitoro."""
    if not addr:
        return ""
    addr = re.sub(r'(\d+)([A-Za-z])', r'\1 \2', addr)
    addr = re.sub(r',([^\s])', r', \1', addr)
    addr = re.sub(r'\s+', ' ', addr)
    return addr.strip()


def cluster_logbook_entries(entries: list, org_name: str = "the host organisation") -> List[Dict[str, Any]]:
    """
    Groups cleaned reportable entries into week-range blocks.
    Each block has:
    - heading: 'WEEK X-Y: Short Title'
    - title: fields of work named in the entries, or the student's own opening words
    - prose: the recorded entries, in order
    - topics, topic_weeks: fields of work named, and the weeks that name them
    - week_range: 'WEEK X-Y' or 'WEEK X'
    - weeks: list of integer week numbers
    - entries: list of contributing logbook entries
    """
    # Group entries by week number
    by_week: Dict[int, List[Any]] = {}
    for entry in entries:
        wn = getattr(entry, "week_number", None)
        if wn is None and isinstance(entry, dict):
            wn = entry.get("week_number")
        if isinstance(wn, int) and wn > 0:
            by_week.setdefault(wn, []).append(entry)

    weeks_present = sorted(by_week.keys())
    if not weeks_present:
        return []

    # A 12-week attachment uses set week ranges. Anything longer is split evenly into about six blocks.
    if weeks_present[-1] <= 12:
        ranges = [[1, 2], [3, 4], [5, 6, 7], [8], [9, 10], [11, 12]]
        groups = [[week for week in block if week in by_week] for block in ranges]
    else:
        size = max(1, (len(weeks_present) + 5) // 6)
        groups = [weeks_present[i:i + size] for i in range(0, len(weeks_present), size)]

    result_blocks = []
    for weeks in filter(None, groups):
        cluster_entries = [entry for week in weeks for entry in by_week[week]]
        prose = _compose_cluster_prose(cluster_entries)
        if not prose:
            continue
        topics = _topics_in(cluster_entries)
        title = _cluster_title(cluster_entries, topics)
        week_label = f"WEEK {weeks[0]}" if len(weeks) == 1 else f"WEEK {weeks[0]}-{weeks[-1]}"
        result_blocks.append({
            "week_range": week_label,
            "title": title,
            "heading": f"{week_label}: {title}",
            "prose": prose,
            "weeks": weeks,
            "topics": topics,
            "topic_weeks": {
                topic: [week for week in weeks if topic in _topics_in(by_week[week])] for topic in topics
            },
            "entries": cluster_entries,
        })

    return result_blocks


# Words in a logbook that name a field of work. Matched as whole words, so
# "performed" is not radio frequency work and "diagram" is not computer memory.
TOPIC_KEYWORDS = (
    ("Wireless Networking", ("nanostation", "access point", "access points", "cambium", "wireless", "wi-fi", "wifi")),
    ("Network Cabling", ("rj45", "crimping", "crimped", "cat5", "cat5e", "cat6", "patch panel", "lan tester")),
    ("Computer Hardware Maintenance", ("motherboard", "ram", "pc assembly", "cpu", "hard disk", "hardware maintenance")),
    ("Local Area Networking", ("ip address", "ip addresses", "subnet", "dhcp", "cisco", "router", "routers", "vlan")),
    ("Website Management", ("wordpress", "xampp", "apache", "php")),
    ("Graphic Design", ("canva", "coreldraw", "flyer", "flyers", "graphic design", "brand identity")),
    ("Backend Development", ("fastapi", "django", "flask", "laravel", "api", "apis", "endpoint", "endpoints", "backend")),
    ("Mobile and Interface Development", ("react", "react native", "expo", "flutter", "frontend", "mobile app", "mobile application")),
    ("Programming", ("java", "python", "javascript", "object-oriented", "oop")),
    ("Containers and Deployment", ("docker", "docker-compose", "kubernetes", "devops")),
    ("Software Testing", ("playwright", "unit test", "unit tests", "integration tests", "junit")),
    ("Server Administration", ("active directory", "domain controller", "ubuntu", "linux")),
)

_DANGLING = {"a", "an", "the", "and", "or", "of", "to", "in", "on", "for", "with", "at", "by", "from", "using", "into"}


def _has_word(text: str, word: str) -> bool:
    return re.search(rf"(?<![\w-]){re.escape(word)}(?![\w-])", text, re.I) is not None


def _join(items: list) -> str:
    items = [str(item) for item in items if str(item).strip()]
    if len(items) < 2:
        return "".join(items)
    return f"{', '.join(items[:-1])} and {items[-1]}"


def _end_sentence(text: str) -> str:
    text = re.sub(r"\s+", " ", text).strip()
    return text if not text or re.search(r"[.!?][\"')’”\]]*$", text) else f"{text}."


def _lines(value: Any) -> List[str]:
    """Split a student's multi-line answer and drop any bullets or numbers they typed."""
    values = value if isinstance(value, (list, tuple)) else str(value or "").splitlines()
    cleaned = (re.sub(r"^\s*(?:[-•*]|\d+[.)])\s*", "", str(line)).strip() for line in values)
    return list(dict.fromkeys(line for line in cleaned if line))


def _field(entry: Any, *names: str) -> str:
    for name in names:
        value = entry.get(name) if isinstance(entry, dict) else getattr(entry, name, None)
        if value and not isinstance(value, (list, tuple)):
            return str(value).strip()
        if value:
            return ", ".join(str(item) for item in value)
    return ""


def _entry_text(entry: Any) -> str:
    raw = _field(entry, "verified_text", "activity_summary", "raw_text", "text")
    day = "Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday"
    raw = re.sub(rf"^(?:Week\s+\d+\s*:\s*|(?:{day})\s*:\s*)", "", raw, flags=re.I).strip()
    return _end_sentence(clean_ocr_suspicious_text(raw))


def _topics_in(entries: list) -> List[str]:
    text = " ".join(
        f"{_entry_text(entry)} {_field(entry, 'tools_used')} {_field(entry, 'equipment_used')}" for entry in entries
    )
    return [topic for topic, words in TOPIC_KEYWORDS if any(_has_word(text, word) for word in words)]


def _topics(clusters: list | None) -> List[str]:
    return list(dict.fromkeys(topic for cluster in (clusters or []) for topic in cluster.get("topics", [])))


def _title_from_words(entries: list) -> str:
    """Use the student's own opening words when no known field of work is named."""
    for entry in entries:
        text = re.sub(r"^(?:I|We)\s+(?:was\s+|were\s+)?", "", _entry_text(entry).rstrip("."), flags=re.I)
        clause = re.split(r"[,;:.]", text)[0]
        first_part = re.split(r"\s+and\s+", clause)[0]
        words = (first_part if len(first_part.split()) >= 3 else clause).split()[:8]
        while words and words[-1].lower() in _DANGLING:
            words.pop()
        if len(words) >= 2:
            title = " ".join(words)
            return title[0].upper() + title[1:]
    return "Training Activities"


def _cluster_title(entries: list, topics: List[str]) -> str:
    return _join(topics[:2]) if topics else _title_from_words(entries)


def _compose_cluster_prose(entries: list) -> str:
    """The recorded entries in order, as paragraphs of up to five entries. Nothing is added."""
    lines = list(dict.fromkeys(text for text in map(_entry_text, entries) if text))
    return "\n\n".join(" ".join(lines[start:start + 5]) for start in range(0, len(lines), 5))


# =========================================================================
# Chapter 1 & 2 Synthesis
#
# These sections go into a report a student signs. Use only what the student
# entered or what the logbook records, and say plainly when something is missing.
# =========================================================================

def synthesize_scope_section(org_name: str, org_address: str, placement_dept: str, clusters: list) -> str:
    """Section 1.4: where the training took place and the fields of work recorded."""
    where = to_title_case_name(org_name)
    if (org_address or "").strip():
        where += f", located at {clean_address_spacing(org_address)}"
    unit = f", within the {placement_dept.strip()}" if (placement_dept or "").strip() else ""
    text = f"The industrial training was undertaken at {where}{unit}."
    topics = _topics(clusters)
    if topics:
        text += f" The work covered {_join([topic.lower() for topic in topics])}."
    return text + " It was limited to the activities recorded in the logbook during the training period."


def synthesize_duration_section(start_str: str, end_str: str, weeks: int = 0, duration: str = "") -> str:
    """Section 1.5, from the confirmed training dates."""
    length = duration or (f"{weeks} weeks" if weeks else "")
    if start_str and end_str:
        text = f"The industrial training commenced on {start_str} and concluded on {end_str}"
        return f"{text}, a period of {length}." if length else f"{text}."
    return f"The industrial training lasted {length}." if length else ""


def _about_organisation(clean_org: str, text: str) -> str:
    """Turn a short answer into a sentence about the organisation, keeping the student's words."""
    text = re.sub(r"\s+", " ", text).strip()
    if not text:
        return ""
    lowered = text[0].lower() + text[1:]
    if re.match(r"(?:a|an|the)\s", text, re.I) and not re.match(r"the\s+(?:company|organi[sz]ation|firm)\b", text, re.I):
        return _end_sentence(f"{clean_org} is {lowered}")
    if re.match(r"(?:founded|established|started|incorporated|based|located|created|registered)\b", text, re.I):
        return _end_sentence(f"It was {lowered}")
    if re.match(r"(?:speciali[sz]ing|providing|offering|producing|manufacturing|selling|building|developing)\b", text, re.I):
        return _end_sentence(f"The organisation is involved in {lowered}")
    return _end_sentence(text[0].upper() + text[1:])


def synthesize_history_section(org_name: str, org_address: str = "", intake: dict | None = None) -> str:
    """Section 2.1, from the student's answers about the organisation."""
    clean_org = to_title_case_name(org_name)
    intake = intake or {}
    sentences = [
        _about_organisation(clean_org, str(intake.get("organisation_what") or "")),
        _about_organisation(clean_org, str(intake.get("organisation_when_where") or "")),
    ]
    if (org_address or "").strip():
        sentences.insert(0, f"{clean_org} is located at {clean_address_spacing(org_address)}.")
    return " ".join(s for s in sentences if s) or f"No background information on {clean_org} was available."


def synthesize_objectives_section(org_name: str, intake: dict) -> str:
    """Section 2.2, in the student's own wording."""
    clean_org = to_title_case_name(org_name)
    goals = _lines((intake or {}).get("organisation_objectives"))
    if not goals:
        return f"No written statement of the objectives of {clean_org} was available."
    first = re.sub(r"^the\s+(?:mission|vision|aim|objective)\s+of\s+.{0,80}?\s+is\s+(?=to\s)", "", goals[0], flags=re.I)
    if len(goals) == 1 and re.match(r"to\s", first, re.I):
        return _end_sentence(f"The main objective of {clean_org} is {first[0].lower()}{first[1:]}")
    intro = f"The stated objectives of {clean_org} are given below."
    return "\n".join([intro, *(_end_sentence(goal[0].upper() + goal[1:]) for goal in goals)])


def synthesize_structure_section(
    org_name: str,
    head_title: str = "",
    units: list | None = None,
    placement_dept: str = "",
    supervisor_title: str = "",
    intake: dict | None = None,
) -> str:
    """Section 2.3. Each sentence appears only if the student supplied its facts."""
    intake = intake or {}
    head = str(intake.get("head_title") or head_title or "").strip()
    unit = str(intake.get("student_unit") or placement_dept or "").strip()
    supervisor = str(intake.get("supervisor_title") or supervisor_title or "").strip()
    unit_list = _lines(intake.get("organisation_units") or units)
    clean_org = to_title_case_name(org_name)

    sentences = []
    if head:
        sentences.append(f"{clean_org} is headed by the {head}.")
    if unit_list:
        sentences.append(f"Its main departments or units are {_join(unit_list)}.")
    if not head and not unit_list:
        sentences.extend(_end_sentence(line) for line in _lines(intake.get("organisation_structure")))
    if unit and supervisor:
        sentences.append(f"During my training, I worked in the {unit} and reported to the {supervisor}.")
    elif unit:
        sentences.append(f"During my training, I worked in the {unit}.")
    elif supervisor:
        sentences.append(f"During my training, I reported to the {supervisor}.")
    return " ".join(sentences) or f"Details of the organisational structure of {clean_org} were not available."


# =========================================================================
# Chapter 3 Synthesis
# =========================================================================

def synthesize_duties_section(
    placement_dept: str = "",
    supervisor_title: str = "",
    clusters: list | None = None,
    user_duties: str = "",
    intake: dict | None = None,
) -> str:
    """Section 3.1: the duties the student listed, or the work recorded if they listed none."""
    intake = intake or {}
    unit = str(intake.get("student_unit") or placement_dept or "").strip()
    supervisor = str(intake.get("supervisor_title") or supervisor_title or "").strip()
    duties = _lines(intake.get("duties") or user_duties) or [c["title"] for c in (clusters or [])]

    role = "During my industrial training, I "
    if unit:
        role += f"was attached to the {unit}"
        role += f" under the supervision of the {supervisor}. " if supervisor else ". "
    elif supervisor:
        role += f"worked under the supervision of the {supervisor}. "
    else:
        role = ""
    if not duties:
        return (role + "My work is described in the activities that follow.").strip()
    bullets = "\n".join(f"• {_end_sentence(duty[0].upper() + duty[1:])}" for duty in duties)
    return f"{role}My duties are listed below.\n\n{bullets}"


def derive_categorised_skills(clusters: list, skills_acquired: Any = None) -> str:
    """Section 3.3: skills the student entered, then fields of work named in the logbook."""
    entered = _lines(re.sub(r"[,;]", "\n", skills_acquired) if isinstance(skills_acquired, str) else skills_acquired)
    known = {skill.casefold() for skill in entered}
    rows = [escape(_end_sentence(skill[0].upper() + skill[1:])) for skill in entered]
    for topic in _topics(clusters):
        if topic.casefold() not in known:
            weeks = sorted({week for c in clusters if topic in c.get("topics", []) for week in c["topic_weeks"][topic]})
            rows.append(f"{escape(topic)}, from work in {_week_phrase(weeks)}.")
    if not rows:
        return "The skills I gained came from the activities recorded in Section 3.2."
    items = "".join(f"<li>{row}</li>" for row in rows)
    return f"<p>The training gave me practical experience in the areas listed below.</p><ul>{items}</ul>"


def _week_phrase(weeks: list) -> str:
    return f"week {weeks[0]}" if len(weeks) == 1 else f"weeks {_join(weeks)}"


TOOL_KEYWORDS = (
    ("nanostation", "Nanostation"), ("cambium", "Cambium Equipment"), ("access point", "Access Point"),
    ("rj45", "RJ45 Connectors"), ("crimping tool", "Crimping Tool"), ("lan tester", "LAN Cable Tester"),
    ("cisco", "Cisco Equipment"), ("ethernet cable", "Ethernet Cable"), ("multimeter", "Multimeter"),
    ("wordpress", "WordPress"), ("canva", "Canva"), ("xampp", "XAMPP"), ("microsoft excel", "Microsoft Excel"),
    ("ubuntu", "Ubuntu Linux"), ("python", "Python"), ("java", "Java"), ("docker", "Docker"), ("git", "Git"),
)

TOOL_CATEGORIES = (
    ("Networking & Infrastructure", ("rj45", "crimping", "cabling", "ethernet", "lan", "nanostation", "cambium",
                                     "access point", "network", "cisco", "router")),
    ("Hardware & System Maintenance", ("ram", "cpu", "motherboard", "hardware", "computer system", "pc")),
    ("Operating Systems & Cloud Platforms", ("linux", "ubuntu", "windows 10", "windows 11", "windows server", "apache",
                                             "xampp", "server", "docker", "render", "vercel", "redis", "supabase", "cloud")),
    ("Programming Languages & Frameworks", ("python", "java", "javascript", "typescript", "php", "sql", "postgresql",
                                            "mysql", "fastapi", "django", "react", "git", "github", "intellij",
                                            "vs code", "playwright", "celery", "postman")),
    ("Design & Office Productivity Tools", ("figma", "canva", "coreldraw", "photoshop", "excel", "word", "powerpoint")),
)


def categorise_tools(tools_list: list, entries: list | None = None) -> str:
    """Section 3.4: recorded tools by type, with the weeks the logbook mentions them."""
    entries = entries or []
    names: List[str] = []

    def add(value: Any) -> None:
        name = clean_ocr_suspicious_text(str(value).strip())
        if len(name) >= 2 and name.casefold() not in {existing.casefold() for existing in names}:
            names.append(name)

    for tool in tools_list or []:
        add(tool)
    for entry in entries:
        for field_name in ("tools_used", "equipment_used"):
            for tool in re.split(r"[,\n]", _field(entry, field_name)):
                add(tool)
    for keyword, name in TOOL_KEYWORDS:
        mentioned = any(_has_word(_entry_text(entry), keyword) for entry in entries)
        if mentioned and not any(_has_word(existing, keyword) for existing in names):
            add(name)
    if not names:
        return "No tools or equipment were recorded for this training."

    grouped: Dict[str, List[str]] = {}
    for name in names:
        category = next((title for title, words in TOOL_CATEGORIES if any(_has_word(name, w) for w in words)),
                        "Other Tools and Equipment")
        weeks = sorted({
            week for entry in entries
            if isinstance(week := (entry.get("week_number") if isinstance(entry, dict) else getattr(entry, "week_number", None)), int)
            and _has_word(f"{_entry_text(entry)} {_field(entry, 'tools_used')} {_field(entry, 'equipment_used')}", name)
        })
        note = f": recorded in {_week_phrase(weeks)}." if weeks else "."
        grouped.setdefault(category, []).append(f"<li>{escape(name)}{note}</li>")
    order = [title for title, _ in TOOL_CATEGORIES] + ["Other Tools and Equipment"]
    return "".join(
        f"<p><strong>{escape(title)}</strong></p><ul>{''.join(grouped[title])}</ul>" for title in order if title in grouped
    )


def synthesize_challenges_and_solutions(intake: dict) -> Tuple[str, str]:
    """Sections 3.5 and 3.6 in the student's words. Both are left out if none were given."""
    answer = intake.get("challenge_pairs") or {}
    pairs = answer.get("pairs", []) if isinstance(answer, dict) and not answer.get("none") else []
    pairs = [(str(p.get("challenge") or "").strip(), str(p.get("solution") or "").strip()) for p in pairs]
    pairs = [pair for pair in pairs if all(pair)]

    def render(label: str, texts: list) -> str:
        if len(texts) == 1:
            return _end_sentence(texts[0])
        return "\n\n".join(f"{label} {i}: {_end_sentence(text)}" for i, text in enumerate(texts, start=1))

    return render("Challenge", [c for c, _ in pairs]), render("Solution", [s for _, s in pairs])


# =========================================================================
# Chapter 4 Synthesis
# =========================================================================

def synthesize_summary_section(org_name: str, placement_dept: str, clusters: list, duration: str = "") -> str:
    """Section 4.1: where, how long, and what each block of weeks covered."""
    text = "This report describes my"
    text += f" industrial training of {duration}" if duration else " industrial training"
    text += f" at {to_title_case_name(org_name)}"
    text += f", in the {placement_dept.strip()}." if (placement_dept or "").strip() else "."
    topics = [(c["weeks"], c["topics"]) for c in (clusters or []) if c.get("topics")]
    if topics:
        text += "\n\n" + " ".join(
            f"In {_week_phrase(weeks)}, the work involved {_join([t.lower() for t in names[:3]])}." for weeks, names in topics
        )
    return text


def synthesize_conclusion_section(org_name: str, clusters: list | None = None) -> str:
    """Section 4.2: what the record shows, with no praise or claims of success."""
    clean_org = to_title_case_name(org_name)
    topics = _topics(clusters)
    if topics:
        gained = f"My training at {clean_org} gave me practical experience in {_join([t.lower() for t in topics])}."
    else:
        gained = f"My training at {clean_org} gave me practical experience of the work described in Chapter Three."
    return f"{gained} The activities in Section 3.2 show how that experience was gained."


def synthesize_recommendations_section(intake: dict | None = None) -> str:
    """Section 4.3: the student's own recommendations. None are written for them."""
    given = _lines((intake or {}).get("recommendations"))
    if not given:
        return "No recommendations were recorded for this training."
    if len(given) == 1:
        return _end_sentence(given[0])
    return "\n\n".join(f"{i}. {_end_sentence(text)}" for i, text in enumerate(given, start=1))


# Phrases from text that earlier versions put in every report, whatever the
# student did. Used to find and rebuild sections that still contain it.
_CANNED_PHRASES = tuple(phrase.casefold() for phrase in (
    "Gymoraflow mobile in React Native", "engineered media pipelines for Nexa Esports",
    "Docker starter templates", "hands-on containerisation and REST API labs",
    "demonstrable competence in modern web stacks",
    "production application architectures, mobile interfaces",
    "my core responsibilities centred on practical technical engineering",
    "To reinforce these engineering deliverables",
    "core duties and technical responsibilities encompassed",
    "designing RESTful APIs using FastAPI and Django, managing database migrations",
    "crimping CAT5e and CAT6 twisted-pair cables using",
    "Mastered WordPress installation, theme customisation",
    "Utilised for technical engineering and operational workflows during the industrial attachment",
    "delivers software products, web architectures, and client consulting",
    "maintaining high engineering standards across web and mobile systems",
    "collaborating with engineering teammates on active sprint deliverables",
    "No insurmountable technical or operational challenges",
    "maintained in accordance with established departmental workflows",
    "while containerising and deploying an application that depended on several interconnected services",
    "ensuring that the API server and the Celery worker ran concurrently",
    "Participated in scheduled technical activities and assignments",
))


def has_canned_text(content: str) -> bool:
    plain = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", unescape(content or ""))).casefold()
    return any(phrase in plain for phrase in _CANNED_PHRASES)
