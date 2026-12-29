"""从交接图层和控件样式生成基础设计变量与应用内草案。"""
from pathlib import Path
import json,re
boards={b['num']:b['layers'] for b in json.loads(Path('handover/01-设计/design.json').read_text())['boards']}
css=Path('handover/03-Web源码/src/prototype.css').read_text()
def token(name):
 return re.search('--'+name+r':\s*([^;]+);',css).group(1)
def style(selector,key):
 block=css.split(selector+' {',1)[1].split('}',1)[0]
 return re.search(key+r':\s*([^;]+);',block).group(1)
variables={'purple':token('purple'),'ink':token('ink'),'yellow':token('yellow'),'paper':token('cream'),'gutter':str(boards[5][0][2])+'px','heading':str(boards[5][0][8])+'px','brand':str(boards[1][0][8])+'px','radius':style('.primary-button','border-radius'),'button':style('.primary-button','min-height'),'line':style('.primary-button','border'),'gap':style('.auth-methods','gap')}
fonts=[]
for font in sorted(Path('Web/public/fonts').glob('*.woff2')):
 if 'roboto' in font.name:continue
 family='Nunito Sans'
 weight='700'
 if 'DSEG' in font.name:family='DSEG'
 else:weight=font.stem.split('-')[-2]
 variant=font.stem.split('-')[-1] if family!='DSEG' else 'normal'
 fonts.append(f"@font-face{{font-family:'{family}';font-weight:{weight};font-style:{variant};src:url('/fonts/{font.name}');font-display:swap}}")
Path('Web/src/design.css').write_text('\n'.join(fonts)+'\n:root{'+''.join('--'+k+':'+v+';' for k,v in variables.items())+'}\n')
Path('Web/src/drafts.json').write_text(json.dumps({n:[l[1].replace('\n',' ') for l in boards[n][:-2]] for n in [177,178]},ensure_ascii=False,indent=2))
