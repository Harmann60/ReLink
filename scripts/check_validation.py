"""Exercise Research lab → Validation in the offline build with existing Playwright."""
import csv
import io
import json
import os
from pathlib import Path

from playwright.sync_api import Page, expect, sync_playwright

BASE_PATH = Path(__file__).resolve().parents[1]
BASE = Path(os.getenv("RELINK_HTML", BASE_PATH / "ReLink.html")).resolve().as_uri()
SCREENS = [(1920, 1080), (1440, 900), (1366, 768), (1280, 720), (1024, 768),
           (768, 1024), (430, 932), (390, 844), (360, 800)]


def exercise(page: Page) -> None:
    def button(name: str):
        return page.get_by_role("button", name=name, exact=True).first

    def download(name: str):
        with page.expect_download() as info:
            page.get_by_role("link", name=name, exact=True).click()
        return json.loads(info.value.path().read_text(encoding="utf-8"))

    def upload(label: str, data: dict):
        page.get_by_label(label, exact=True).set_input_files({
            "name": "input.json", "mimeType": "application/json",
            "buffer": json.dumps(data).encode(),
        })

    def screens(state: str):
        page.evaluate("document.fonts.ready")
        for width, height in SCREENS:
            page.set_viewport_size({"width": width, "height": height})
            assert page.evaluate("document.documentElement.scrollWidth") <= width, (state, width)
            assert page.locator(".case-study").evaluate("""el =>
                [...el.querySelectorAll('button,a,summary,input')].every(control=>{
                    const box=control.getBoundingClientRect()
                    return !box.width || (box.left>=-1 && box.right<=innerWidth+1)
                })"""), (state, width)
        print(state, "fits", len(SCREENS), "screens")
        page.set_viewport_size({"width": 390, "height": 844})

    page.goto(BASE + "#/research?scene=snow")
    button("Validation").click()
    expect(page.locator(".reading")).to_be_visible()
    screens("Reports")
    for i, pick in enumerate(["Closed"] * 6 + ["Restricted traffic"] * 3):
        briefing = page.locator(".briefing")
        expect(briefing).to_contain_text(f"Report {i+1} / 9")
        if i < 6:
            assert "on foot" not in page.locator(".reading").inner_text()
        if i < 7:
            assert "13:00" not in page.locator(".reading").inner_text()
        if i < 4:
            assert "280 m" not in page.locator(".reading").inner_text()
        if i == 4:
            expect(briefing).to_contain_text("280 m restored")
            expect(briefing).to_contain_text("100 m remaining")
            screens("Reported progress")
        if i == 6:
            expect(briefing).to_contain_text("16:21:35")
            expect(briefing).to_contain_text("on foot")
        submit = button("Finish review" if i == 8 else "Record & continue")
        expect(submit).to_be_disabled()
        button(pick).click()
        submit.click()
        if i == 0:
            partial = download("Export log")
            assert len(partial["decisions"]) == 1 and "16:42" not in json.dumps(partial)
    expect(page.locator(".briefing")).to_contain_text("9 / 9 matched")
    assert download("Export log")["matched"] == 9
    screens("Decision log")
    button("Start again").click()
    expect(page.locator(".briefing")).to_contain_text("Report 1")
    expect(page.locator(".reading aside li")).to_have_count(0)
    button("Field records").click()
    screens("Closure worksheet")
    button("Try an incomplete log").click()
    section = page.locator(".check-result")
    expect(section).to_contain_text("Hold comparison · 2 issues")
    expect(section).to_contain_text("The time is missing")
    screens("Incomplete sample")
    audit = download("Export checklist")
    assert audit["kind"] == "synthetic"
    assert [(r["line"], r["code"]) for r in audit["issues"]] == [(3, "late"), (4, "missingTime")]
    assert "kalpa-training" not in json.dumps(audit)
    button("Clear record").click()
    with page.expect_download() as template:
        page.get_by_role("link", name="Blank worksheet").click()
    header = template.value.path().read_text().strip()
    assert header == (BASE_PATH / "docs/validation/closures.csv").read_text().strip()
    csv_file = io.StringIO()
    writer = csv.DictWriter(csv_file, header.split(","))
    writer.writeheader()
    for i in range(2):
        writer.writerow(dict(case_id="Private", model_region="A", model_road_id=i, road_authority_id=i,
                             observed_at_iso="2023-12-31T18:15Z", source_reference="Study, restricted",
                             source_license="internal", verification_state="verified", inspection_required="no",
                             vehicle_restrictions="none", available_to_planner_at_iso="2023-12-31T18:30Z",
                             likely_min=60, actual_start_iso=f"2024-01-01T0{i}:00+05:30",
                             reopened_at_iso=f"2024-01-01T0{i+1}:00+05:30"))
    file = page.locator(".field-check input[type=file]")
    file.set_input_files(dict(name="record.csv", mimeType="text/csv", buffer=csv_file.getvalue().encode()))
    expect(section).to_contain_text("Enter the documented decision time")
    page.locator(".decision-clock input").fill("2024-01-01T00:00")
    expect(section).to_contain_text("Ready for human review")
    assert "Private" not in json.dumps(download("Export checklist"))
    file.set_input_files(dict(name="bad.csv", mimeType="text/csv", buffer=b"bad"))
    expect(section).to_contain_text("Hold comparison")
    page.reload()
    expect(page.locator(".field-check")).to_be_visible()
    expect(section).to_contain_text("What gets checked?")
    button("Compare repair orders").click()
    inputs = download("Forecast template")
    log = download("Completion template")
    button("Try the Kalpa example").click()
    before = download("Export prediction")
    assert "result" not in before and before["prediction"]["ordersTested"] == 24
    button("Reveal example log").click()
    result = page.locator(".order-result")
    expect(result).to_contain_text("15,670 fewer")
    expect(result).to_be_in_viewport()
    page.locator(".log-scrub input").press("End")
    expect(result.locator(".compare-curves strong")).to_have_text(["0 isolated", "0 isolated"])
    after = download("Export comparison")
    assert after["prediction"] == before["prediction"]
    assert after["result"]["differencePersonMinutes"] == 15670 * 60
    page.locator(".order-result summary").click()
    screens("Comparison")
    button("Reset").click()
    inputs["kind"] = log["kind"] = "local"
    upload("Load forecast inputs", dict(inputs, decisionAt="2025-01-10T03:00:00Z"))
    alert = page.locator(".record-comparison [role=alert]")
    expect(alert).to_contain_text("after the decision")
    upload("Load forecast inputs", inputs)
    expect(page.locator(".locked-order")).to_contain_text("Unverified local record")
    upload("Load completion log", dict(log, jobs=log["jobs"][:-1]))
    expect(alert).to_contain_text("every closed road")
    expect(result).to_have_count(0)
    upload("Load completion log", log)
    expect(result).to_contain_text("15,670 fewer")
    expect(alert).to_have_count(0)
    button("हिन्दी").click()
    button("गहरी थीम").click()
    expect(result).to_contain_text("समय के अनुसार अस्पताल पहुँच")
    screens("Hindi comparison in dark mode")
    button("फील्ड रिकॉर्ड").click()
    button("अधूरा रिकॉर्ड आज़माएँ").click()
    expect(section).to_contain_text("तुलना रोकें")
    screens("Hindi worksheet in dark mode")
    button("रिपोर्ट क्रम").click()
    expect(page.locator(".briefing")).to_contain_text("रिपोर्ट 1")
    screens("Hindi report in dark mode")


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
        try:
            page = browser.new_page(reduced_motion="reduce")
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.context.set_offline(True)
            page.set_default_timeout(10000)
            exercise(page)
            assert not errors, errors
        finally:
            browser.close()
