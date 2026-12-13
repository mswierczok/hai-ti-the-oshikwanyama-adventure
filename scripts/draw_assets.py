"""Draw the original small pixel UI symbols and the five terrain tiles."""
from pathlib import Path
from PIL import Image, ImageDraw
import random

icons = {
    'home': ['.......','...x...','..xxx..','.xxxxx.','xxxxxxx','.xx.xx.','.xx.xx.'],
    'map': ['.xx.xx.','xx.xxx.','x..x.x.','x.x..x.','xxx.xx.','xx.xx..','.......'],
    'book': ['.......','xxx.xxx','x.xx..x','x..x..x','x..x..x','xxxxxxx','.xx.xx.'],
    'music': ['....xxx','....xxx','....x..','....x..','.xxxx..','xxxxx..','.xxx...'],
    'person': ['..xxx..','..xxx..','...x...','.......','.xxxxx.','xxxxxxx','xxxxxxx'],
    'flame': ['...x...','...xx..','.x.xx..','.xxxxx.','xxxxxxx','xxx.xxx','.xx.xx.'],
    'star': ['...x...','..xxx..','xxxxxxx','.xxxxx.','..xxx..','.xx.xx.','.x...x.'],
    'spark': ['...x...','...x...','..xxx..','xxxxxxx','..xxx..','...x...','...x...'],
    'scroll': ['.xxxxx.','xx...xx','..xxx.x','..x...x','..xxx.x','.x....x','.xxxxx.'],
    'chat': ['.......','.xxxxx.','xxxxxxx','x.x.x.x','xxxxxxx','.xxx...','.x.....'],
    'cards': ['.xxxx..','.x..xx.','xx..xxx','x...x.x','x...x.x','xxxxx.x','..xxxxx'],
    'lock': ['..xxx..','.x...x.','.x...x.','xxxxxxx','xxx.xxx','xxx.xxx','xxxxxxx'],
    'check': ['.......','......x','.....xx','x...xx.','xx.xx..','.xxx...','..x....'],
    'chest': ['.......','.xxxxx.','xxxxxxx','xxx.xxx','xxxxxxx','x.....x','xxxxxxx'],
    'flag': ['.xxxxx.','.xxxx..','.xxx...','.x.....','.x.....','.x.....','xxx....'],
    'clock': ['..xxx..','.x...x.','x..x..x','x..xx.x','x.....x','.x...x.','..xxx..'],
    'arrow': ['.......','...x...','....x..','xxxxxx.','....x..','...x...','.......'],
    'compass': ['..xxx..','.x...x.','x...x.x','x..xx.x','x.xx..x','.x...x.','..xxx..'],
    'trophy': ['xxxxxxx','x.xxx.x','.xxxxx.','..xxx..','...x...','..xxx..','.xxxxx.'],
    'boots': ['x..x...','x..x...','x..x...','xx.xx..','xx.xx..','xxx.xxx','xxx.xxx'],
}
colors = {'flame':'#f09a50','chat':'#a9b879','cards':'#e4ad62','music':'#d99b76','lock':'#b3a78a','check':'#c3d48f'}
for name, data in icons.items():
    img=Image.new('RGBA',(16,16)); draw=ImageDraw.Draw(img)
    for y,row in enumerate(data):
        for x,v in enumerate(row):
            if v=='x': draw.rectangle((1+x*2,1+y*2,2+x*2,2+y*2),colors.get(name,'#f3c76e'))
    img.save(f'assets/icons/{name}.png')
    if name in ('chest','flag','star','boots','trophy'): img.save(f'assets/items/{name}.png')

badge=Image.new('RGB',(32,32),'#242619'); d=ImageDraw.Draw(badge)
d.polygon([(7,2),(24,2),(30,8),(30,23),(24,29),(7,29),(2,23),(2,8)],fill='#a46a37')
d.polygon([(8,4),(23,4),(28,9),(28,22),(23,27),(8,27),(4,22),(4,9)],fill='#463824')
d.ellipse((9,8,23,22),fill='#e8a94d')
d.polygon([(15,5),(18,13),(25,16),(18,18),(15,26),(12,18),(5,16),(12,13)],fill='#ffe4a0')
d.rectangle((14,14,16,16),fill='#895428')
for size in (32,180,192,512):
    badge.resize((size,size),Image.Resampling.NEAREST).save(f'assets/icons/app-{size}.png')

palettes=[
    ('#968044','#b79a52','#786838','#c6a360','#d3ac69','#4c512f','#667049'),
    ('#93784b','#ad8a4c','#80633e','#cbab6b','#dfba7d','#4b532f','#6e7741'),
    ('#997952','#ba925a','#855c3f','#cda76b','#e2bd7a','#576042','#697747'),
    ('#7e7649','#a09254','#66613c','#b3a064','#d7b672','#435d43','#5e7351'),
    ('#9b6552','#b3815d','#845145','#cc9769','#edb276','#55413e','#71604d'),
]
trail=[(79,180),(66,153),(77,132),(46,104),(113,76),(82,50),(88,24),(79,0)]

for n,(ground,light,dark,path,edge,leaf,leaflight) in enumerate(palettes,1):
    r=random.Random(18+n); img=Image.new('RGB',(160,180),ground); d=ImageDraw.Draw(img)
    for _ in range(580):
        x,y=r.randrange(160),r.randrange(180)
        d.rectangle((x,y,x+r.randint(0,8),y+r.randint(0,4)),r.choice([ground,ground,light,dark]))
    for _ in range(270):
        x,y=r.randrange(160),r.randrange(180)
        d.line([(x,y),(x,y-2),(x+1,y-1)],fill=r.choice([dark,light]))
    if n==4:
        d.ellipse((92,93,154,139),fill='#a8a371')
        d.ellipse((96,95,150,135),fill='#467a79')
        d.ellipse((104,99,145,129),fill='#67a293')
        for _ in range(21):
            x,y=r.randrange(108,140),r.randrange(103,125)
            d.line((x,y,x+4,y),fill='#87b5a0')
    d.line(trail, fill='#6e4b33',width=14,joint='curve')
    d.line(trail, fill=edge,width=11,joint='curve')
    d.line(trail, fill=path,width=7,joint='curve')

    def tree(x,y):
        d.ellipse((x-8,y-1,x+13,y+3),fill=dark)
        d.line((x,y,x,y-11),fill='#453528',width=3)
        d.line((x,y-6,x-7,y-12),fill='#453528',width=2)
        d.line((x,y-7,x+7,y-12),fill='#453528',width=2)
        d.polygon([(x-13,y-12),(x-10,y-16),(x-5,y-16),(x-3,y-19),(x+6,y-19),(x+7,y-16),(x+11,y-16),(x+15,y-12)],fill=leaf)
        d.line((x-7,y-16,x+5,y-16),fill=leaflight,width=2)
        d.line((x+3,y-14,x+11,y-14),fill=leaflight)
    def hut(x,y):
        d.ellipse((x-9,y-4,x+12,y+4),fill=dark)
        d.rectangle((x-7,y-13,x+7,y),fill='#b77a48')
        d.line((x-5,y-9,x-5,y-1),fill='#dfac67')
        d.rectangle((x-2,y-7,x+2,y),fill='#423322')
        d.polygon([(x-10,y-11),(x,y-23),(x+11,y-11)],fill='#644629')
        d.polygon([(x-9,y-12),(x,y-22),(x+9,y-12)],fill='#d5a35b')
        d.line((x-5,y-14,x,y-21,x+5,y-14),fill='#f4cb77')

    for x,y in [(17,25),(136,26),(29,65),(142,86),(27,150),(136,163),(18,98),(122,142)]:
        tree(x,y)
    if n in (1,2,3,5):
        for x,y in [(120,50),(138,56),(21,126)]+([(37,135),(115,123)] if n in (2,3) else []):hut(x,y)
    if n==3:
        for i,col in enumerate(['#a8503d','#ecd285','#8b4140']):
            x,y=106+i*16,104
            d.rectangle((x,y,x+11,y+7),fill='#60412e')
            d.rectangle((x-1,y-4,x+12,y+1),fill=col)
            d.line((x,y-4,x+11,y-4),fill='#f3ce89')
    if n==4:
        for x,y in [(125,147),(123,151),(35,121)]:
            d.rectangle((x,y,x+5,y+2),fill='#60564d')
            d.line((x,y+1,x,y+4),fill='#60564d')
            d.line((x+4,y+1,x+4,y+4),fill='#60564d')
            d.point((x+5,y-1),fill='#453a35')
    img.save(f'assets/environments/world-{n:02}/trail.png')

# Short synthesized UI chime, available offline without Web Audio initialization.
import math, struct, wave
with wave.open('assets/audio/reward.wav','wb') as sound:
    sound.setparams((1,2,16000,0,'NONE','not compressed'))
    notes=(523.25,659.25,783.99)
    for hz in notes:
        sound.writeframes(b''.join(struct.pack('<h', int(2100 * (1-i/1120) *
            (1 if math.sin(i*hz*2*math.pi/16000)>0 else -1))) for i in range(1120)))
