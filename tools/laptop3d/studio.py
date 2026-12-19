"""Bakes the studio light into one picture, so a visitor's phone does not have to calculate it.

Needs: pip install playwright pillow, and Chrome. First run `npm run studio`, then:
python studio.py 128
"""
import asyncio,functools,http.server,threading,io,base64,sys
from PIL import Image
from playwright.async_api import async_playwright
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
async def main():
    s=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(H,directory="."));threading.Thread(target=s.serve_forever,daemon=True).start()
    async with async_playwright() as pw:
        b=await pw.chromium.launch(channel="chrome",args=["--ignore-gpu-blocklist"]);p=await b.new_page();p.on("pageerror",lambda e:print("ERR",e));p.on("console",lambda m:print(m.text))
        await p.route("**/v.html",lambda r:r.fulfill(body="<script type=module>import {bake} from './build/studio.js';window.bake=bake</script>",content_type="text/html"));await p.goto(f"http://127.0.0.1:{s.server_port}/v.html");await p.wait_for_function("!!window.bake")
        im=Image.open(io.BytesIO(base64.b64decode((await p.evaluate("n=>bake(n)",int(sys.argv[1]))).split(",")[1]))).convert("RGB");im.save("../../assets/laptop/studio.webp",lossless=True,method=6,exact=True);print(im.size)
        await b.close()
asyncio.run(main())
