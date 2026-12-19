# photo on the left, mine on the right, both brightened the same way. cmp.py <out prefix> <names>
import asyncio,functools,http.server,threading,io,sys,re
import numpy as np
from PIL import Image
from playwright.async_api import async_playwright
src=open("v2.py",encoding="utf-8").read(); HTML=re.search(r'HTML = b"""(.*?)"""',src,re.S)[1]
V={ # photo, crop, open, yaw, pitch, zoom, tx, ty
"side":("7.png",(555,330,1370,560),0,-1.5708,0.0,1.28,0,0),
"sidefront":("7.png",(555,380,825,500),0,-1.5708,0.0,3.7,-590,10),
"siderear":("7.png",(1090,380,1360,500),0,-1.5708,0.0,3.7,590,10),
"back":("4.png",(535,160,1375,720),.9,3.78,.3,1.05,0,0),
"backleft":("4.png",(760,500,1100,720),.9,3.78,.3,3,-330,480),
"corner":("8.png",(740,440,1010,610),0,4.02,.42,3.0,-330,230),
"closed":("8.png",(550,280,1370,610),0,4.02,.42,1.1,0,0),
"front":("2.png",(540,90,1380,700),1,0,.2,1.02,0,0),
"frontlow":("2.png",(555,500,965,700),1,0,.2,2.2,-430,480),
"quarter":("3.png",(540,150,1385,740),1,-.62,.3,1.05,0,0),
"quarterlow":("3.png",(960,540,1320,730),1,-.62,.3,2.8,400,470),
"leftports":("10.png",(1010,400,1370,540),1,2.35,.12,2.4,430,400),
"backright":("10.png",(845,330,1120,490),1,2.35,.2,2.6,-300,420),
"under":("5.webp",(550,130,1370,760),0,0,-1.5,1.08,0,0),
"underq":("6.png",(610,30,1310,860),1,2.62,-.75,1.0,0,0),
"underl":("10.png",(550,410,1050,670),1,4.05,-.25,1.1,0,0),
}
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
async def main():
    names=sys.argv[2].split(",") if len(sys.argv)>2 else list(V)
    h=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(H,directory="."));threading.Thread(target=h.serve_forever,daemon=True).start()
    async with async_playwright() as pw:
        b=await pw.chromium.launch(channel="chrome",args=["--ignore-gpu-blocklist"]);p=await b.new_page(viewport={"width":900,"height":640})
        p.on("pageerror",lambda e:print("ERR",e))
        await p.route("**/v.html",lambda r:r.fulfill(body=HTML,content_type="text/html"));await p.goto(f"http://127.0.0.1:{h.server_port}/v.html");await p.wait_for_function("window.ok")
        g=lambda im:Image.fromarray((255*(np.asarray(im)/255.)**.5).astype("uint8"))
        for k in range(0,len(names),3):
            o=Image.new("RGB",(1808,640*len(names[k:k+3])),(255,0,255))
            for i,n in enumerate(names[k:k+3]):
                f,box,op,ya,pi,z,tx,ty=V[n]; a=Image.open("ref10/"+f).convert("RGB").crop(box); q=min(900/a.width,640/a.height); a=a.resize((int(a.width*q),int(a.height*q)),Image.LANCZOS)
                o.paste((255,255,255),(0,i*640,900,i*640+640)); o.paste(g(a),((900-a.width)//2,i*640+(640-a.height)//2))
                await p.evaluate(f"snap({op},{ya},{pi},'#ffffff',{z},{tx},{ty})"); o.paste(g(Image.open(io.BytesIO(await p.screenshot())).convert("RGB")),(908,i*640))
            o.save(f"{sys.argv[1]}{k//3}.jpg",quality=90)
        await b.close()
asyncio.run(main())
