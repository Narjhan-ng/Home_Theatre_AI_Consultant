import pytest
from tools.acoustic_calculations import calculate_rt60, calculate_room_modes
from tools.geometric_utils import calculate_speaker_positions, calculate_viewing_distance


def test_calculate_rt60():
    """Test RT60 calculation with Sabine equation."""
    result = calculate_rt60(
        room_volume=50,
        wall_area=80,
        floor_area=20,
        ceiling_area=20,
        wall_material="drywall",
        floor_material="carpet",
        ceiling_material="drywall"
    )

    assert "rt60_seconds" in result
    assert "rating" in result
    assert "recommendation" in result
    assert result["rt60_seconds"] > 0
    assert isinstance(result["rating"], str)
    assert isinstance(result["recommendation"], str)


def test_calculate_rt60_optimal_range():
    """Test that optimal RT60 values return 'optimal' rating."""
    # Room that should have optimal RT60 (0.3-0.5s)
    result = calculate_rt60(
        room_volume=40,
        wall_area=70,
        floor_area=20,
        ceiling_area=20,
        wall_material="drywall",
        floor_material="carpet",
        ceiling_material="acoustic_tile"
    )

    # Should be in acceptable or optimal range
    assert result["rating"] in ["optimal", "acceptable"]


def test_calculate_room_modes():
    """Test room mode calculation for a rectangular room."""
    result = calculate_room_modes(
        length=6.0,
        width=4.0,
        height=2.5
    )

    assert "axial_modes_hz" in result
    assert "clustered_modes" in result
    assert "recommendation" in result

    # Check that modes are calculated for all dimensions
    assert "length" in result["axial_modes_hz"]
    assert "width" in result["axial_modes_hz"]
    assert "height" in result["axial_modes_hz"]

    # Each dimension should have 3 modes
    assert len(result["axial_modes_hz"]["length"]) == 3
    assert len(result["axial_modes_hz"]["width"]) == 3
    assert len(result["axial_modes_hz"]["height"]) == 3

    # Modes should be in ascending order
    for dimension in ["length", "width", "height"]:
        modes = result["axial_modes_hz"][dimension]
        assert modes == sorted(modes)


def test_calculate_speaker_positions():
    """Test speaker position calculation."""
    result = calculate_speaker_positions(
        room_length=6,
        room_width=4,
        listening_position_from_back_wall=2,
        speaker_type="bookshelf"
    )

    assert "listening_position" in result
    assert "front_left" in result
    assert "front_right" in result
    assert "center" in result
    assert "notes" in result

    # Listening position should be centered
    assert result["listening_position"]["x"] == 2.0  # room_width / 2

    # Front speakers should be symmetric
    assert result["front_left"]["x"] < result["listening_position"]["x"]
    assert result["front_right"]["x"] > result["listening_position"]["x"]

    # Front L/R should have toe-in
    assert result["front_left"]["toe_in_degrees"] == 15
    assert result["front_right"]["toe_in_degrees"] == 15


def test_calculate_speaker_positions_tower():
    """Test that tower speakers have different distances than bookshelf."""
    bookshelf_result = calculate_speaker_positions(
        room_length=6,
        room_width=4,
        listening_position_from_back_wall=2,
        speaker_type="bookshelf"
    )

    tower_result = calculate_speaker_positions(
        room_length=6,
        room_width=4,
        listening_position_from_back_wall=2,
        speaker_type="tower"
    )

    # Tower speakers should be positioned differently (further)
    # Calculate distance from listening position to front left
    import math

    listening_pos = bookshelf_result["listening_position"]
    bookshelf_dist = math.sqrt(
        (bookshelf_result["front_left"]["x"] - listening_pos["x"])**2 +
        (bookshelf_result["front_left"]["y"] - listening_pos["y"])**2
    )

    tower_dist = math.sqrt(
        (tower_result["front_left"]["x"] - listening_pos["x"])**2 +
        (tower_result["front_left"]["y"] - listening_pos["y"])**2
    )

    assert tower_dist > bookshelf_dist


def test_calculate_viewing_distance():
    """Test viewing distance calculation for different resolutions."""
    result = calculate_viewing_distance(
        screen_size_inches=65,
        resolution="4K"
    )

    assert "screen_size_inches" in result
    assert "resolution" in result
    assert "min_viewing_distance_meters" in result
    assert "max_viewing_distance_meters" in result
    assert "optimal_distance_meters" in result
    assert "screen_height_meters" in result

    assert result["screen_size_inches"] == 65
    assert result["resolution"] == "4K"
    assert result["min_viewing_distance_meters"] > 0
    assert result["max_viewing_distance_meters"] > result["min_viewing_distance_meters"]
    assert result["optimal_distance_meters"] >= result["min_viewing_distance_meters"]
    assert result["optimal_distance_meters"] <= result["max_viewing_distance_meters"]


def test_calculate_viewing_distance_resolution_differences():
    """Test that lower resolutions require greater viewing distances."""
    result_4k = calculate_viewing_distance(65, "4K")
    result_1080p = calculate_viewing_distance(65, "1080p")
    result_720p = calculate_viewing_distance(65, "720p")

    # Lower resolution should require greater viewing distance
    assert result_4k["min_viewing_distance_meters"] < result_1080p["min_viewing_distance_meters"]
    assert result_1080p["min_viewing_distance_meters"] < result_720p["min_viewing_distance_meters"]
