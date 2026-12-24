"""Resolve art independently of gameplay. A manual setting wins over prompt hints."""

import re

PLACES = {
    "reef": r"\b(?:underwater|ocean|deep sea|aqua\w*|reefs?|coral|Atlantis|submerged|submarine|seabed|undersea)\b",
    "grove": r"\b(?:forest\w*|grove|woods?|woodland\w*|jungles?|rainforest|gardens?|trees?)\b",
    "dunes": r"\b(?:deserts?|dunes?|sands?|sandy|pyramids?|canyon|egypt|sahara|badlands)\b",
    "sky": r"\b(?:mountains?|snowy peaks?|alpine|glacier|clouds?|sky|himalayas?|ice peaks?)\b",
    "arena": r"\b(?:pagoda|dojo|temple|monastery|shrine|courtyard)\b",
    "neon": r"\b(?:neon|cyberpunk|futuristic|city|cities|rooftops?|skyscrapers?|downtown|metropolis)\b",
}
WEATHER = {
    "storm": r"\bstorm\w*|thunder|rain\w*.*night|night.*rain",
    "rain": r"\brain(?:y|ing|fall)?\b|drizzle",
    "snow": r"\bsnow\w*|blizzard",
    "night": r"\bnight\w*|moonlit|midnight",
    "clear": r"\b(?:sunset|sunrise|daytime|sunny|clear|noon)\b",
}


def first(text, patterns, default=None):
    return next(
        (key for key, pat in patterns.items() if re.search(pat, text, re.IGNORECASE)), default
    )


def chapter_rules(req):
    sections = re.split(r"\b(?:level|chapter|stage)\s*(\d+)\b", req.prompt.lower())
    shared = sections[0]
    overrides = dict(zip(sections[1::2], sections[2::2], strict=True))
    rules = []
    for i in range(req.count):
        text = overrides.get(str(i + 1), "")
        world = req.environment or first(text, PLACES) or first(shared, PLACES)
        weather = first(text, WEATHER) or first(shared, WEATHER)
        rules.append((world, weather))
    return rules


def apply_rules(req, pitch, old):
    rules = chapter_rules(req)
    for i, chapter in enumerate(pitch.chapters):
        if req.action == "extend" and i < len(old.chapters):
            continue
        world, weather = rules[i]
        if world:
            chapter.world = world
        if weather:
            chapter.weather = weather
    return pitch


def presentation(req, pitch, previous):
    if req.style != "Custom":
        return req.style, "natural"
    if previous and previous["style"] == "Custom" and req.action == "extend":
        return previous.get("artBase", "Cinematic"), previous.get("palette", "natural")
    bases = {
        "Pixel art": "pixel|8.bit|16.bit",
        "Low poly": "low.poly|faceted",
        "Cartoon": "toon|anime|cel.shad",
        "Realistic": "photo|realistic",
        "Fantasy": "magic|fantasy|enchanted",
        "Stylized": "poster|graphic|ink|comic|stylized",
    }
    colors = {
        "mono": "monochrome|black and white|noir|greyscale|grayscale",
        "gold": "warm|gold|sepia",
        "ice": "cool|icy|frost|ice blue",
        "pink": "magenta|pink|rose",
    }
    base = (
        first(req.prompt, bases)
        or first(pitch.art, bases)
        or (previous or {}).get("artBase", "Stylized")
    )
    palette = (
        first(req.prompt, colors)
        or first(pitch.art, colors)
        or (previous or {}).get("palette", "natural")
    )
    return base, palette
