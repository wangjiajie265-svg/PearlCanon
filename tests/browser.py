from pathlib import Path
import argparse
import json
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument("path", type=Path, nargs="?", default=Path("dist/PearlCanon.html"))
parser.add_argument("--channel")
parser.add_argument("--screens", type=Path)
args = parser.parse_args()
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel=args.channel)
    page = browser.new_page(offline=True, viewport={"width": 1400, "height": 950})
    page.set_default_timeout(7000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("request", lambda req: errors.append(req.url) if req.url.startswith("http") else None)
    page.goto(args.path.resolve().as_uri())
    loc = page.locator
    for width in (1400, 1024, 820, 320, 390):
        page.set_viewport_size({"width":width, "height":844})
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), width
        if args.screens and width in (1400,390):
            args.screens.mkdir(exist_ok=True, parents=True)
            img = "preview.png" if width == 1400 else "mobile.png"
            page.screenshot(path=args.screens / img, full_page=True)
    import io
    import wave
    loc("#help").click()
    assert loc("#dialog").is_visible()
    page.keyboard.press("Escape")
    loc("#hint").click()
    assert loc(".hinted").get_attribute("data-slot")=="1"
    loc(".hinted").click()
    assert loc("#next").is_visible()
    assert loc("#grid .extra, #grid .miss").count()==0
    loc("#undo").click()
    assert loc("#next").is_hidden()
    bridge=loc('#instrument [data-row="0"][data-slot="1"]')
    bridge.focus()
    page.keyboard.press("Enter")
    loc("#tempo").select_option("144")
    loc("#play").click()
    page.wait_for_function("document.querySelector('#drops circle')")
    page.wait_for_function("document.querySelector('#grid .lit')")
    loc("#hear").click()
    page.wait_for_function("playback?.target && document.querySelector('#grid .lit')")
    assert loc("#drops circle").count()==0
    loc("#hear").click()
    assert page.evaluate("playback===null")
    with page.expect_download() as info:
        loc("#save").click()
    sound=info.value.path().read_bytes()
    with wave.open(io.BytesIO(sound)) as pcm:
        assert pcm.getframerate()==32000 and pcm.getsampwidth()==2
        assert pcm.getnframes()==113600
        assert any(pcm.readframes(1000))
    loc("#next").click()
    page.reload()
    assert loc("#title").inner_text().startswith("02")
    assert "1 / 18" in loc("#progress").text_content()
    loc("#picker").click()
    loc('[data-level="17"]').click()
    loc("#compact summary").click()
    loc('#compact button[aria-pressed="false"]').first.click()
    assert loc("#undo").is_enabled()
    loc("#reset").click()
    assert loc("#undo").is_disabled()
    for i in range(6):
        loc("#hint").click()
        loc(".hinted").click()
    assert loc("#next").is_visible()
    loc("#next").click()
    loc('[data-level="2"]').click()
    page.set_viewport_size({"width":1280,"height":800})
    settled=page.evaluate("""()=>{
        for(let i=0;i<18;i++){
            choose(i)
            for(let k=0;k<6&&!$('hint').hidden;k++){
                $('hint').click()
                document.querySelector('.hinted').dispatchEvent(new MouseEvent('click',{bubbles:true}))
            }
            if($('next').hidden)return false
        }
        return $('progress').textContent
    }""")
    assert settled=="通关 18 / 18"
    page.reload()
    assert loc("#progress").text_content()==settled
    assert not errors, errors
    browser.close()
    print("PASS offline desktop, mobile, interactions and exports")
