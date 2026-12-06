# builds docs/qa/aging/chapters-side-by-side.png from the per-chapter hero crops written by tests/aging.mjs
from PIL import Image, ImageDraw, ImageFont
D='docs/qa/aging/'; ages=[27,28,29,30,31,32,35,41,50,58]; L=[0,0,1,1,1,2,4,6,8,9]; skip={6,7,9}
J=[Image.open(D+'crop-ch%02d-james.png'%i) for i in range(1,11)]; S=[Image.open(D+'crop-ch%02d-sarah.png'%i) for i in range(1,11)]
w,h=J[0].size; W=w*3//2; H=h*3//2
try: F=ImageFont.load_default(18); F2=ImageFont.load_default(15)
except TypeError: F=F2=ImageFont.load_default()
out=Image.new('RGB',((W+8)*10+8,(H+8)*2+86),'#2a1e3a'); d=ImageDraw.Draw(out)
for n in range(10):
  x=8+n*(W+8); col='#ff9a7a' if n in skip else '#ffd75e'
  d.text((x+4,6),'CH%d%s'%(n+1,' *' if n in skip else ''),fill=col,font=F); d.text((x+4,28),'age %d  gray L%d'%(ages[n],L[n]),fill='#c8b8d0',font=F2)
  out.paste(J[n].resize((W,H),Image.NEAREST),(x,50)); out.paste(S[n].resize((W,H),Image.NEAREST),(x,50+H+8))
d.text((8,out.size[1]-28),'* chapter opens with a years-later time skip (gray steps up most). In-chapter skips: Brooklyn Deli move (L2), the reunion (L8), the cottage (L10). See aging-sheet.png.',fill='#ff9a7a',font=F2)
out.save(D+'chapters-side-by-side.png'); print(out.size)
