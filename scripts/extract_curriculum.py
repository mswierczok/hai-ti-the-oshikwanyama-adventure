"""Preserve original layout and wording of extracts; cite printed and PDF pages separately."""
import json
import re
import subprocess
from pathlib import Path

directory = Path('data/curriculum')
pages = subprocess.check_output(['pdftotext','-layout',str(directory / 'hai-ti.pdf'),'-'], stderr=subprocess.DEVNULL).decode().split('\f')
bounds = [7,11,13,19,25,31,37,41,53,59,65,71,79]
units = []
for start, stop in zip(bounds, bounds[1:]):
    unit = []
    for printed in range(start,stop):
        page = pages[printed-4]
        lines = [line.rstrip() for line in page.splitlines() if 'A Beginner’s Guide' not in line]
        excerpt = re.sub(r'\n{3,}', '\n\n', '\n'.join(lines)).strip('\n ')
        if excerpt:
            unit.append({'page':printed,'pdfPage':printed-3,'text':excerpt})
    units.append(unit)
(directory / 'excerpts.js').write_text('export const excerpts = '+json.dumps(units,ensure_ascii=False,indent=2)+';\n')
