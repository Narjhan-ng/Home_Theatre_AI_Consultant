"""End-to-end integration tests for Home Theater AI Consultant."""
import pytest
import os
import sys
from fastapi.testclient import TestClient

# Add parent directory to path
sys.path.append(os.path.dirname(os.path.dirname(__file__)))

from main import app


client = TestClient(app)


def test_health_check():
    """Test basic health check endpoint."""
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert "dependencies" in data


def test_root_endpoint():
    """Test root endpoint returns API info."""
    response = client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert "message" in data or "name" in data


def test_room_save_endpoint():
    """Test saving room configuration."""
    room_data = {
        "dimensions": {"length": 6, "width": 4, "height": 2.5},
        "walls": [
            {"x1": 0, "y1": 0, "x2": 6, "y2": 0},
            {"x1": 6, "y1": 0, "x2": 6, "y2": 4},
            {"x1": 6, "y1": 4, "x2": 0, "y2": 4},
            {"x1": 0, "y1": 4, "x2": 0, "y2": 0},
        ],
        "doors": [{"x": 0, "y": 2, "width": 0.9}],
        "windows": [{"x": 3, "y": 0, "width": 1.5, "height": 1.2}],
        "furniture": [
            {"type": "sofa", "x": 3, "y": 3, "rotation": 0},
            {"type": "tv_stand", "x": 3, "y": 0.5, "rotation": 0},
        ],
        "source": "test",
    }

    response = client.post("/api/room/save", json=room_data)
    assert response.status_code == 200

    data = response.json()
    assert "config_id" in data
    assert data["config_id"] is not None


def test_product_search_integration():
    """Test product search functionality."""
    from rag.product_retrieval import search_products

    # Test search (may return empty if no data ingested)
    results = search_products(
        query="bookshelf speakers for home theater",
        category="speaker",
        max_price=1000,
        min_rating=4.0,
        top_k=5,
    )

    # Should return a list (may be empty)
    assert isinstance(results, list)

    # If results exist, validate structure
    if results:
        product = results[0]
        assert "product_id" in product
        assert "name" in product
        assert "price" in product
        assert "category" in product


def test_acoustic_calculations():
    """Test acoustic calculation tools."""
    from tools.acoustic_calculations import calculate_rt60, calculate_room_modes

    # Test RT60 calculation
    rt60_result = calculate_rt60(
        room_volume=60.0,  # 6m x 4m x 2.5m
        wall_area=50.0,
        floor_area=24.0,
        ceiling_area=24.0,
        wall_material="drywall",
        floor_material="carpet",
        ceiling_material="drywall",
    )

    assert "rt60_seconds" in rt60_result
    assert "rating" in rt60_result
    assert "recommendation" in rt60_result
    assert rt60_result["rt60_seconds"] > 0

    # Test room modes calculation
    modes_result = calculate_room_modes(
        room_length=6.0, room_width=4.0, room_height=2.5, max_mode=3
    )

    assert "axial_modes" in modes_result
    assert "tangential_modes" in modes_result
    assert "oblique_modes" in modes_result
    assert len(modes_result["axial_modes"]) > 0


def test_budget_allocation():
    """Test budget allocation tool."""
    from tools.acoustic_calculations import allocate_budget

    budget_result = allocate_budget(total_budget=5000, priority="balanced")

    assert "speakers" in budget_result
    assert "amplifier" in budget_result
    assert "subwoofer" in budget_result
    assert "screen" in budget_result
    assert "acoustic_treatment" in budget_result

    # Check total adds up
    total = sum(budget_result.values())
    assert abs(total - 5000) < 1  # Allow for rounding


def test_speaker_positioning():
    """Test speaker positioning calculation."""
    from tools.geometric_utils import calculate_speaker_positions

    positions = calculate_speaker_positions(
        room_length=6.0,
        room_width=4.0,
        listener_x=4.0,
        listener_y=2.0,
        system_type="5.1",
    )

    assert len(positions) > 0
    for pos in positions:
        assert "type" in pos
        assert "x" in pos
        assert "y" in pos
        assert "angle" in pos


def test_cache_functionality():
    """Test Redis caching."""
    from cache import check_redis_health, get_cache_stats

    # Check Redis is available (may not be in CI)
    redis_healthy = check_redis_health()
    if redis_healthy:
        stats = get_cache_stats()
        assert isinstance(stats, dict)
        assert "total_keys" in stats or "error" in stats


def test_full_consultation_workflow():
    """
    Test complete consultation workflow.
    Note: WebSocket testing requires different approach, this tests the components.
    """
    # 1. Create room data
    room_config = {
        "room_length": 6,
        "room_width": 4,
        "room_height": 2.5,
        "budget": 3000,
        "wall_material": "drywall",
        "floor_material": "carpet",
        "ceiling_material": "drywall",
        "priority": "balanced",
    }

    # 2. Test acoustic calculations
    from tools.acoustic_calculations import calculate_rt60, allocate_budget

    volume = (
        room_config["room_length"]
        * room_config["room_width"]
        * room_config["room_height"]
    )
    wall_area = (
        2
        * (room_config["room_length"] + room_config["room_width"])
        * room_config["room_height"]
    )
    floor_area = room_config["room_length"] * room_config["room_width"]

    rt60 = calculate_rt60(
        room_volume=volume,
        wall_area=wall_area,
        floor_area=floor_area,
        ceiling_area=floor_area,
        wall_material=room_config["wall_material"],
        floor_material=room_config["floor_material"],
        ceiling_material=room_config["ceiling_material"],
    )

    assert rt60["rt60_seconds"] > 0

    # 3. Test budget allocation
    budget = allocate_budget(
        total_budget=room_config["budget"], priority=room_config["priority"]
    )

    assert sum(budget.values()) == room_config["budget"]

    # 4. Test speaker positioning
    from tools.geometric_utils import calculate_speaker_positions

    listener_x = room_config["room_length"] * 0.67
    listener_y = room_config["room_width"] * 0.5

    positions = calculate_speaker_positions(
        room_length=room_config["room_length"],
        room_width=room_config["room_width"],
        listener_x=listener_x,
        listener_y=listener_y,
        system_type="5.1",
    )

    assert len(positions) >= 5  # At least 5 speakers for 5.1

    print("\n✓ Full consultation workflow test passed!")
    print(f"  RT60: {rt60['rt60_seconds']}s ({rt60['rating']})")
    print(f"  Budget allocated: ${sum(budget.values())}")
    print(f"  Speaker positions calculated: {len(positions)}")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "-s"])
