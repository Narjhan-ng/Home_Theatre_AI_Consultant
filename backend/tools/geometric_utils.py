"""Geometric calculation tools for speaker placement."""
import math
from datapizza.tools import tool


@tool
def calculate_speaker_positions(
    room_length: float,
    room_width: float,
    listening_position_from_back_wall: float,
    speaker_type: str = "bookshelf"
) -> dict:
    """
    Calculate optimal speaker positions for stereo or surround setup.

    Args:
        room_length: Room length in meters
        room_width: Room width in meters
        listening_position_from_back_wall: Distance from back wall in meters
        speaker_type: Type of speakers (bookshelf, tower, surround)

    Returns:
        dict with recommended positions
    """
    # Listening position (centered width, specified depth)
    listening_pos = {
        "x": room_width / 2,
        "y": room_length - listening_position_from_back_wall
    }

    # Front speakers: equilateral triangle with listener
    # Distance from listener: ~2-3 meters for bookshelf, ~3-4 for towers
    speaker_distance = 2.5 if speaker_type == "bookshelf" else 3.5

    # 60-degree angle for equilateral triangle
    angle = math.radians(30)  # Half of 60 degrees from center

    front_left = {
        "x": listening_pos["x"] - speaker_distance * math.sin(angle),
        "y": listening_pos["y"] - speaker_distance * math.cos(angle),
        "toe_in_degrees": 15  # Slight toe-in toward listener
    }

    front_right = {
        "x": listening_pos["x"] + speaker_distance * math.sin(angle),
        "y": listening_pos["y"] - speaker_distance * math.cos(angle),
        "toe_in_degrees": 15
    }

    # Center channel (optional)
    center = {
        "x": listening_pos["x"],
        "y": front_left["y"],  # Same distance as L/R
        "toe_in_degrees": 0
    }

    return {
        "listening_position": listening_pos,
        "front_left": {k: round(v, 2) for k, v in front_left.items()},
        "front_right": {k: round(v, 2) for k, v in front_right.items()},
        "center": {k: round(v, 2) for k, v in center.items()},
        "notes": "Positions are in meters from bottom-left corner (0,0). Speaker height should be at ear level (~1.2m)."
    }


@tool
def calculate_viewing_distance(screen_size_inches: int, resolution: str = "4K") -> dict:
    """
    Calculate optimal viewing distance based on screen size and resolution.

    Args:
        screen_size_inches: Diagonal screen size in inches
        resolution: Screen resolution (4K, 1080p, 720p)

    Returns:
        dict with recommended viewing distances
    """
    # Conversion factor for different resolutions (based on visual acuity)
    resolution_factors = {
        "4K": 1.0,      # 1.0-1.5x screen height
        "1080p": 1.5,   # 1.5-2.5x screen height
        "720p": 2.0     # 2.0-3.0x screen height
    }

    factor = resolution_factors.get(resolution, 1.5)

    # Screen height calculation (16:9 aspect ratio)
    screen_height_inches = screen_size_inches / math.sqrt(16**2 + 9**2) * 9
    screen_height_meters = screen_height_inches * 0.0254

    min_distance = screen_height_meters * factor
    max_distance = screen_height_meters * (factor + 0.5)

    return {
        "screen_size_inches": screen_size_inches,
        "resolution": resolution,
        "min_viewing_distance_meters": round(min_distance, 2),
        "max_viewing_distance_meters": round(max_distance, 2),
        "optimal_distance_meters": round((min_distance + max_distance) / 2, 2),
        "screen_height_meters": round(screen_height_meters, 2)
    }
