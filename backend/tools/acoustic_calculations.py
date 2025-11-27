"""Acoustic calculation tools for room analysis."""
from datapizza.tools import tool


@tool
def calculate_rt60(
    room_volume: float,
    wall_area: float,
    floor_area: float,
    ceiling_area: float,
    wall_material: str = "drywall",
    floor_material: str = "carpet",
    ceiling_material: str = "drywall"
) -> dict:
    """
    Calculate RT60 (reverberation time) using Sabine equation.

    Args:
        room_volume: Room volume in cubic meters
        wall_area: Total wall area in square meters
        floor_area: Floor area in square meters
        ceiling_area: Ceiling area in square meters
        wall_material: Material type (drywall, concrete, wood)
        floor_material: Material type (carpet, hardwood, tile)
        ceiling_material: Material type (drywall, acoustic_tile)

    Returns:
        dict with RT60 value and acoustic rating
    """
    # Absorption coefficients (average across 500-2000 Hz)
    absorption_coeffs = {
        "drywall": 0.05,
        "concrete": 0.02,
        "wood": 0.10,
        "carpet": 0.30,
        "hardwood": 0.10,
        "tile": 0.01,
        "acoustic_tile": 0.70
    }

    # Calculate total absorption
    total_absorption = (
        wall_area * absorption_coeffs.get(wall_material, 0.05) +
        floor_area * absorption_coeffs.get(floor_material, 0.10) +
        ceiling_area * absorption_coeffs.get(ceiling_material, 0.05)
    )

    # Sabine equation: RT60 = 0.161 * V / A
    rt60 = 0.161 * room_volume / total_absorption if total_absorption > 0 else 0

    # Rating based on home theater standards (optimal: 0.3-0.5s)
    if 0.3 <= rt60 <= 0.5:
        rating = "optimal"
    elif 0.2 <= rt60 < 0.3 or 0.5 < rt60 <= 0.7:
        rating = "acceptable"
    else:
        rating = "needs_treatment"

    return {
        "rt60_seconds": round(rt60, 2),
        "rating": rating,
        "recommendation": _get_rt60_recommendation(rt60)
    }


def _get_rt60_recommendation(rt60: float) -> str:
    """Generate recommendation based on RT60 value."""
    if rt60 < 0.2:
        return "Room is too dead. Consider removing some absorption or adding diffusion."
    elif rt60 < 0.3:
        return "Room is slightly dry. May benefit from subtle acoustic treatment."
    elif rt60 <= 0.5:
        return "Excellent RT60 for home theater! No treatment needed."
    elif rt60 <= 0.7:
        return "Room is slightly live. Consider adding absorption panels on walls."
    else:
        return "Room is too reverberant. Significant acoustic treatment needed (panels, bass traps)."


@tool
def calculate_room_modes(length: float, width: float, height: float) -> dict:
    """
    Calculate room modes (standing waves) for a rectangular room.

    Args:
        length: Room length in meters
        width: Room width in meters
        height: Room height in meters

    Returns:
        dict with axial modes and recommendations
    """
    speed_of_sound = 343  # m/s at 20°C

    # Calculate axial modes (most problematic)
    modes = {
        "length": [speed_of_sound / (2 * length * n) for n in range(1, 4)],
        "width": [speed_of_sound / (2 * width * n) for n in range(1, 4)],
        "height": [speed_of_sound / (2 * height * n) for n in range(1, 4)]
    }

    # Flatten and sort all modes
    all_modes = sorted([f for mode_list in modes.values() for f in mode_list])

    # Check for problematic mode clustering (modes within 5 Hz)
    clustered = []
    for i in range(len(all_modes) - 1):
        if all_modes[i+1] - all_modes[i] < 5:
            clustered.append((all_modes[i], all_modes[i+1]))

    return {
        "axial_modes_hz": {
            "length": [round(f, 1) for f in modes["length"]],
            "width": [round(f, 1) for f in modes["width"]],
            "height": [round(f, 1) for f in modes["height"]]
        },
        "clustered_modes": clustered,
        "recommendation": _get_mode_recommendation(clustered)
    }


def _get_mode_recommendation(clustered: list) -> str:
    """Generate recommendation based on mode clustering."""
    if not clustered:
        return "Room dimensions have good modal distribution. No major bass issues expected."
    elif len(clustered) <= 2:
        return "Some modal clustering detected. Consider bass traps in corners."
    else:
        return "Significant modal clustering. Recommend bass traps and subwoofer positioning adjustment."
