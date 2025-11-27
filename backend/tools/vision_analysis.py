"""Vision-based floor plan analysis using GPT-4V."""
from datapizza.clients.openai import OpenAIClient
from datapizza.type import Media, MediaBlock, TextBlock
import os
import json


FLOOR_PLAN_ANALYSIS_PROMPT = """Analyze this floor plan image and extract the following information in JSON format:

{
  "dimensions": {
    "length": <length in meters>,
    "width": <width in meters>,
    "height": <height in meters, if shown>,
    "unit": "<unit used: meters, feet>",
    "confidence": <confidence 0-1>
  },
  "room_shape": "<rectangular, L-shaped, square, irregular>",
  "doors": [
    {
      "location": "<north, south, east, west wall>",
      "width": <width in meters>,
      "position_from_corner": <distance in meters>
    }
  ],
  "windows": [
    {
      "location": "<wall>",
      "width": <width in meters>,
      "position_from_corner": <distance in meters>
    }
  ],
  "furniture": [
    {
      "type": "<sofa, table, bed, etc>",
      "location": "<description of position>",
      "approximate_x": <x coordinate in meters>,
      "approximate_y": <y coordinate in meters>
    }
  ],
  "materials": {
    "walls": "<drywall, concrete, wood, brick, unknown>",
    "floor": "<carpet, hardwood, tile, unknown>",
    "ceiling": "<drywall, acoustic_tile, unknown>"
  },
  "architectural_features": [
    "<alcove, column, sloped_ceiling, etc>"
  ],
  "notes": "<any additional observations>",
  "overall_confidence": <0-1 scale indicating interpretation confidence>
}

IMPORTANT:
- If dimensions are shown with labels/measurements, extract them accurately
- If no measurements shown, estimate based on typical room proportions
- Use meters as the default unit (convert if feet are shown)
- For furniture, estimate positions relative to walls
- Set confidence low (0.3-0.5) if image quality is poor or ambiguous
- If height is not shown, omit it from dimensions
- Provide clear notes about assumptions made

Return ONLY the JSON object, no additional text.
"""


async def analyze_floor_plan(image_path: str) -> dict:
    """
    Analyze a floor plan image using GPT-4V.

    Args:
        image_path: Path to the floor plan image

    Returns:
        dict with extracted floor plan data
    """
    client = OpenAIClient(
        api_key=os.getenv("OPENAI_API_KEY"),
        model="gpt-4o"  # GPT-4 with vision
    )

    # Create media object
    media = Media(
        media_type="image",
        source_type="path",
        source=image_path,
        extension=image_path.split('.')[-1]
    )

    # Analyze with vision model
    response = await client.a_invoke(
        input=[
            TextBlock(content=FLOOR_PLAN_ANALYSIS_PROMPT),
            MediaBlock(media=media)
        ]
    )

    # Parse JSON response
    try:
        # Extract JSON from response (may have markdown code blocks)
        response_text = response.text.strip()

        # Remove markdown code blocks if present
        if response_text.startswith("```json"):
            response_text = response_text.replace("```json", "").replace("```", "").strip()
        elif response_text.startswith("```"):
            response_text = response_text.replace("```", "").strip()

        analysis = json.loads(response_text)
        return analysis
    except json.JSONDecodeError as e:
        print(f"Failed to parse JSON: {e}")
        print(f"Raw response: {response.text}")
        return {
            "error": "Failed to parse vision model response",
            "raw_response": response.text,
            "overall_confidence": 0.0
        }


def parse_vision_to_room_config(vision_data: dict) -> dict:
    """
    Convert vision analysis to RoomConfiguration format.

    Args:
        vision_data: Output from analyze_floor_plan

    Returns:
        dict compatible with RoomConfiguration table
    """
    # Handle errors
    if "error" in vision_data:
        return None

    dimensions = vision_data.get("dimensions", {})
    materials = vision_data.get("materials", {})

    return {
        "length": dimensions.get("length"),
        "width": dimensions.get("width"),
        "height": dimensions.get("height"),
        "wall_material": materials.get("walls", "unknown"),
        "floor_material": materials.get("floor", "unknown"),
        "ceiling_material": materials.get("ceiling", "unknown"),
        "doors": vision_data.get("doors", []),
        "windows": vision_data.get("windows", []),
        "furniture": vision_data.get("furniture", []),
        "room_shape": vision_data.get("room_shape", "rectangular"),
        "source": "upload"
    }
