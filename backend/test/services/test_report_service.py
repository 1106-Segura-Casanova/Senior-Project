# Purpose: unit test for the report_service file (specically the math stuff)

from app.services.report_service import level_for, percent

def test_level_for_thresholds():
    assert level_for(85) == "Advanced"
    assert level_for(74) == "Proficient"
    assert level_for(50) == "Developing"
    assert level_for(49) == "Beginning"

def test_percent_rounds_and_handles_zero():
    assert percent(67, 90) == 74
    assert percent(0, 0) == 0
