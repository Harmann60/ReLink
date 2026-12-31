"""Exercise Research lab → Validation in the offline build with existing Playwright."""
import json
import os
from pathlib import Path

from playwright.sync_api import Page, expect, sync_playwright

BASE = Path(__file__).resolve().parents[1].joinpath("ReLink.html").as_uri()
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
    for i, pick in enumerate(["Closed"] * 3 + ["Restricted traffic"] * 3):
        briefing = page.locator(".briefing")
        expect(briefing).to_contain_text(f"Report {i+1} / 6")
        if i < 3:
            assert "on foot" not in page.locator(".reading").inner_text()
        if i < 4:
            assert "13:00" not in page.locator(".reading").inner_text()
        if i == 3:
            expect(briefing).to_contain_text("16:21:35")
            expect(briefing).to_contain_text("on foot")
        submit = button("Finish review" if i == 5 else "Record & continue")
        expect(submit).to_be_disabled()
        button(pick).click()
        submit.click()
        if i == 0:
            partial = download("Export log")
            assert len(partial["decisions"]) == 1 and "16:42" not in json.dumps(partial)
    expect(page.locator(".briefing")).to_contain_text("6 / 6 matched")
    assert download("Export log")["matched"] == 6
    screens("Decision log")
    button("Start again").click()
    expect(page.locator(".briefing")).to_contain_text("Report 1")
    expect(page.locator(".reading aside li")).to_have_count(0)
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
