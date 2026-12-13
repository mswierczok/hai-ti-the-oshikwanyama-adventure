"""Extract and foot-align the character-sheet derivatives with nearest-neighbour scaling."""
from pathlib import Path
from PIL import Image, ImageOps

root = Path('assets/characters/visto')
atlas = Image.open(root / 'reference-derived.png').convert('RGBA')

def remove_key(sprite):
    pixels = []
    for r, g, b, a in sprite.getdata():
        excess = g - max(r, b)
        if excess > 45:
            pixels.append((0, 0, 0, 0))
        elif excess > 3:
            pixels.append((r, max(r, b), b, a))
        else:
            pixels.append((r, g, b, a))
    sprite.putdata(pixels)
    return sprite.crop(sprite.getbbox())

def extract(col, row, path, size, height=None, flip=False):
    cell = atlas.crop(tuple(round(size * i / 4) for size, i in
                            zip((*atlas.size, *atlas.size), (col, row, col+1, row+1))))
    sprite = remove_key(cell)
    if flip:
        sprite = ImageOps.mirror(sprite)
    scale = min((size[0]-2)/sprite.width, (height or size[1]-2)/sprite.height)
    sprite = sprite.resize((round(sprite.width*scale), round(sprite.height*scale)), Image.Resampling.NEAREST)
    result = Image.new('RGBA', size)
    result.paste(sprite, ((size[0]-sprite.width)//2, size[1]-1-sprite.height))
    result.save(root / path)

extract(0,0,'sprites/full.png',(64,96))
for col,row,expression in ((1,0,'neutral'),(2,0,'happy'),(3,0,'thinking'),(0,1,'surprised'),(1,1,'celebration')):
    extract(col,row,f'portraits/{expression}.png',(96,96),88)
for direction,row,start,flip in (('south',1,2,False),('north',2,0,False),('east',2,2,True),('west',3,0,False)):
    for i in range(2):
        extract(start+i,row,f'animations/{direction}-{i+1}.png',(32,48),42,flip)
extract(2,3,'sprites/idle.png',(32,48),42)
extract(3,3,'animations/celebrate.png',(64,96),88)
