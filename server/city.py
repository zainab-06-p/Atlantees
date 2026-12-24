"""Rules for one persistent settlement across the campaign."""

import re

PLACES = r"(?:cit(?:y|ies)|towns?|villages?|metropolis|settlements?|municipality|districts?|neighbou?rhoods?)"
BUILD = r"(?:creat(?:e|ing)|build(?:ing)?|construct(?:ing)?|design(?:ing)?|manag(?:e|ing)|grow(?:ing)?|develop(?:ing)?|expand(?:ing)?|plan(?:ning)?|rebuild(?:ing)?|found|run(?:ning)?)"
CITY = re.compile(
    rf"\b(?:{PLACES}[- ]?(?:build(?:ers?|ing)?|planning|management|sim(?:ulator|ulation)?|tycoon)|simcity|cities[ :]+skylines|urban planning)\b"
    rf"|\b{BUILD}\s+(?:(?!(?:game|simulator|race|racing|maze|shooter|platformer|duel|puzzle|in|through|across|around|from|outside|inside)\b)[\w'-]+ ){{0,5}}{PLACES}\b"
    rf"|\b{PLACES}\b.{{0,70}}\b(?:unlock|expand|build|buy|acquire|develop)\b.{{0,35}}\b(?:land|plots?|businesses|enterprises|houses|districts?|buildings?|shops?)\b"
    r"|\b(?:mayor|town hall)\b.{0,65}\b(?:land|rank|build|develop|grow|manage)\b"
    r"|\b(?:build|place|construct)\b.{0,28}\b(?:homes|houses|apartments)\b.{0,45}\b(?:roads|shops|businesses|parks|factories)\b"
)
RANKS = [
    "Planner",
    "Councilor",
    "Mayor",
    "City Manager",
    "Commissioner",
    "Prefect",
    "Governor",
    "Chancellor",
    "Premier",
    "Minister",
    "President",
    "High Steward",
]
BEATS = [
    "The survey crew sets up Town Hall. Give the first families a home, a livelihood and a place to meet.",
    "Makers arrive with tools and a plan for a workshop district. Decide where to put their first storefronts.",
    "A growing population needs jobs. Fit offices into the skyline while keeping room for green spaces.",
    "Visitors want to stay the night. A new hotel district could fund your next expansion.",
    "A new generation asks for homes near the businesses their parents founded.",
    "Merchants offer to fund the next expansion if the streets can carry their trade.",
    "A citizens’ assembly calls for more common ground as the town grows.",
    "Entrepreneurs are waiting at the border. Make a new neighborhood for them.",
    "The council votes to bring more families into the heart of town.",
    "Old industrial blocks face redevelopment. Decide how much space to give back to the parks.",
    "The last suburban charter is on the ballot. Grow the local economy to earn the votes.",
    "The founders return to walk the streets. Complete the final charter in their honor.",
]


def identity(rng, hero):
    name = rng.choice(
        ["Juniper", "Copper", "Glass", "Marigold", "Opal", "Cedar", "Amber", "Willow"]
    ) + rng.choice(
        [
            " Bay",
            " Vale",
            " Heights",
            " Reach",
            " Point",
            " Springs",
            " Bayou",
            " Ridge",
        ]
    )
    origin, ending = rng.choice(
        [
            (
                "The last train left behind a station and sixteen families.",
                "Trains arrive every morning now. The families set a brass star into the platform where it all began.",
            ),
            (
                "An abandoned factory is the only address on the old survey map.",
                "The old factory bell sounds over a new skyline. Every plot on the map has a story.",
            ),
            (
                "A cooperative has bought its first patch of land with a decade of savings.",
                "The founders sign a permanent charter. Their children inherit the keys to a thriving city.",
            ),
            (
                "Three generations of traders have camped here each summer. This year they want to stay.",
                "The summer market becomes a year-round destination. The traders retire on the streets they helped name.",
            ),
        ]
    )
    return (
        name,
        f"{origin} As {hero}, found {name} and earn the council’s trust to expand the city.",
        ending,
    )


def charter(i, difficulty):
    side = i + 3
    targets = {
        "residents": 8 * (i + 1) + (4 if difficulty == "hard" else 0),
        "business": i + 1,
        "parks": 1 + i // 2,
    }
    return {
        "rank": RANKS[i],
        "targets": targets,
        "grant": 200 + i * 50,
        "plots": side**2,
        "expansion": 2 * side + 1,
    }


def align(pitch):
    """The UI and simulator use the same rewards, including after an AI edit."""
    for i, chapter in enumerate(pitch.chapters):
        chapter.secret = chapter.variation = False
        chapter.modifier = "classic"
        chapter.enemy = "City council"
        chapter.reward = f"{RANKS[i]} · +{2 * i + 7} plots · ${200 + i * 50}"
