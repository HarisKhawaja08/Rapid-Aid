REQUIREMENTS: dict[str, tuple[str, ...]] = {
    "medical": ("ambulance",),
    "fire": ("fire_truck",),
    "collapse": ("rescue",),
    "security": ("police",),
    "accident": ("ambulance", "police"),
    "flood": ("rescue",),
    "wild_animal": ("rescue",),
}
