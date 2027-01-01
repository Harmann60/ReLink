"""Optional browser checks. Uses an existing Playwright installation and Chromium."""
import json
import os
from pathlib import Path
import sys
from tempfile import TemporaryDirectory

from playwright.sync_api import Page, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SCREENS = [(1440, 900), (1366, 768), (820, 1024), (390, 844)]
ROUTES = ("", "simulator", "operations", "live", "compare", "research", "history", "validation",
          "methodology", "challenge", "field", "streets", "routes")


def exercise(page: Page, base: str, dest: Path) -> None:
    def click(name: str) -> None:
        page.get_by_role("button", name=name, exact=True).first.click()

    def download(name: str, filename: str) -> str:
        with page.expect_download() as info:
            click(name)
        path = dest / filename
        info.value.save_as(path)
        return path.read_text(encoding="utf-8")

    def wait_for_map() -> None:
        page.wait_for_selector(".ops-map")

    page.goto(base)
    click("Start simulation")
    click("Diagram")
    click("Street map")
    page.locator('[title="Next repair"]').click()
    assert "3,370" in page.locator(".stats").inner_text()
    page.locator('[title="Previous repair"]').click()
    page.locator(".playbar .play").click()
    page.wait_for_function("""() => +document.querySelector('.track input').value > 0""")
    page.locator(".playbar .play").click()
    assert "43780" in download("Export CSV", "sim.csv")
    click("Operations")
    wait_for_map()
    assert "52,855.2" in page.locator(".ops-stats").inner_text()
    click("Measure")
    for x, y in [(100, 150), (160, 170)]:
        page.locator(".ops-map").click(position={"x": x, "y": y})
    assert "km" in page.locator(".measured").inner_text()
    click("End ruler")
    click("Fit roads")
    click("Full map")
    click("Show panel")
    page.locator(".ops-panel .what-if button").filter(has_text="Chungling").click()
    page.wait_for_selector(".what-changed")
    assert "no open approach" in page.locator(".ops-alert").inner_text()
    click("Return to previous plan")
    wait_for_map()
    page.locator(".ops-panel .ops-tabs button").nth(1).click()
    page.wait_for_selector(".ops-pair")
    page.reload()
    page.wait_for_selector(".ops-pair")
    assert "5 h 20 min" in page.locator(".ops-panel").inner_text()
    click("Risk")
    assert "Sensitivity" in page.locator(".ops-panel").inner_text()
    click("Files")
    assert "Kalpa" in download("Equipment CSV", "fleet.csv")
    assert "Kalpa" in download("Population CSV", "people.csv")
    assert len(json.loads(download("GeoJSON", "roads.json"))["features"]) == 7
    assert "Peo town road" in download("Schedule CSV", "schedule.csv")
    assert len(json.loads(download("Report JSON", "case.json"))["plans"]) == 12
    click("Save locally")
    click("Restore local save")
    wait_for_map()
    assert page.pdf(format="A4", print_background=True).startswith(b"%PDF")
    page.locator(".ops-top select").nth(1).select_option("1")
    wait_for_map()
    assert "76,271.7" in page.locator(".ops-stats").inner_text()
    page.get_by_label("Elapsed minutes").press("ArrowRight")
    page.get_by_label("Stop active work").select_option("0-120")
    page.locator(".ops-commit button").last.click()
    wait_for_map()
    click("हिन्दी")
    click("गहरी थीम")
    assert "89,811.7" in page.locator(".ops-stats").inner_text()
    click("English")
    click("Light theme")
    for option in range(1, 6):
        page.locator(".ops-top select").first.select_option(str(option))
        wait_for_map()
    click("Research lab")
    page.locator(".recorded summary").click()
    assert "Lower isolation 15" in page.locator(".recorded").inner_text()
    page.locator(".recorded select").select_option("Gain per hour")
    assert "Lower isolation 7" in page.locator(".recorded").inner_text()
    click("Himachal history")
    click("Keep closed")
    page.locator(".record-nav button").last.click()
    for phrase in ("falling stones", "Sumdo"):
        assert phrase in page.locator("article").first.inner_text()
        assert "Pedestrians can cross" not in page.locator("article").first.inner_text()
        click("Keep closed")
        page.locator(".record-nav button").last.click()
    assert "Pedestrians can cross" in page.locator("article").first.inner_text()
    page.go_back()
    click("Uncertainty")
    wait_for_map()
    assert "Sensitivity" in page.locator(".ops-panel").inner_text()
    click("Live drill")
    click("Close road")
    click("History")


def main() -> None:
    offline = "--offline" in sys.argv
    html = Path(os.getenv("RELINK_HTML", ROOT / "ReLink.html"))
    base = html.resolve().as_uri() if offline else os.getenv("BASE", "http://127.0.0.1:8000/")
    errors: list[str] = []
    with sync_playwright() as pw, TemporaryDirectory() as temp:
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
        try:
            page = browser.new_page(viewport={"width": 1440, "height": 900}, reduced_motion="reduce")
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.context.set_offline(offline)
            page.set_default_timeout(12000)
            exercise(page, base, Path(temp))
            for width, height in SCREENS:
                page.set_viewport_size({"width": width, "height": height})
                for route in ROUTES:
                    page.goto(base + "#/" + route + "?scene=snow")
                    page.wait_for_selector("main." + route if route and route != "simulator" else
                                           "#simulator" if route else ".landing")
                    if route == "operations":
                        page.wait_for_selector(".ops-map")
                    page.evaluate("document.fonts.ready")
                    assert page.evaluate("document.documentElement.scrollWidth") <= width, (route, width)
                print(f"Checked {len(ROUTES)} routes at {width} px")
            assert not errors, errors
        finally:
            browser.close()


if __name__ == "__main__":
    main()
