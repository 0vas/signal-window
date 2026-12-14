"""Optional deterministic fixture generator. Python 3, standard library only."""
from pathlib import Path
import json
folder = Path(__file__).parent
lines = []
for n, (service, failures) in enumerate([('checkout',0),('catalog',1),('checkout',5),('catalog',0),
                                         ('checkout',9),('catalog',1),('checkout',1),('catalog',0)]):
    for i in range(30):
        failed = i < failures
        lines.append(json.dumps(dict(time=f'2026-12-13T09:{10+n//2:02}:{2*i:02}Z',
            service=service, status=503 if failed else 404 if i==29 else 200,
            ms=700+43*i if failed else 65+(i*19+n*7)%107),separators=(',',':')))
lines.insert(12,'{"time":"missing fields"}')
lines.insert(203,'partial line')
text='\n'.join(lines)+'\n'
(folder/'requests.jsonl').write_text(text,encoding='utf-8')
(folder/'example.js').write_text('const exampleLog = '+json.dumps(text)+';\n',encoding='utf-8')
