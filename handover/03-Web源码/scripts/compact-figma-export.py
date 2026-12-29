from pathlib import Path
import re, html, sys
source=Path(sys.argv[1]) if len(sys.argv)>1 else Path.home()/'Downloads/Bemi-Figma-完整弹窗-2026-11-09.html'
target=Path('exports/Bemi-Figma-全部页面-2026-11-09.html')
s=source.read_text()
styles={name:dict(part.split(':',1) for part in rules.split(';') if ':' in part) for name,rules in re.findall(r'\.(e\d+)\{([^}]+)\}',s)}
resources={}; defs={}
def attrs(tag):return {k:html.unescape(v) for k,v in re.findall(r'([\w:-]+)="([^"]*)"',tag)}
def resource(data):
 if data not in resources:resources[data]='resource'+str(len(resources))
 return resources[data]
def svg_image(m):
 a=attrs(m.group()); data=a.get('href',a.get('xlink:href',''))
 if not data.startswith('data:'):return m.group()
 ident=resource(data); key=(ident,a.get('width',''),a.get('height',''))
 if key not in defs:defs[key]='image'+str(len(defs))
 a.pop('href',None);a.pop('xlink:href',None);a['href']='#'+defs[key]
 return '<use '+' '.join(f'{k}="{html.escape(v,quote=True)}"' for k,v in a.items())+'></use>'
s=re.sub(r'<image\b[^>]*>\s*</image>',svg_image,s)
def html_image(m):
 a=attrs(m.group());data=a.get('src','')
 if not data.startswith('data:'):return m.group()
 ident=resource(data);c=styles.get(a.get('class',''),{});fit=c.get('object-fit','fill')
 size={'cover':'cover','contain':'contain','fill':'100% 100%','none':'auto','scale-down':'contain'}.get(fit,'cover')
 a.pop('src',None);a.pop('srcset',None);alt=a.pop('alt','');a['role']='img';a['aria-label']=alt
 a['style']=f'background-image:var(--{ident});background-repeat:no-repeat;background-size:{size};background-position:{c.get("object-position","50% 50%")};'+('display:inline-block;' if c.get('display')=='inline' else '')
 return '<div '+' '.join(f'{k}="{html.escape(v,quote=True)}"' for k,v in a.items())+'></div>'
s=re.sub(r'<img\b[^>]*>(?:\s*</img>)?',html_image,s)
# SVG image assets remain vectors referencing a single embedded bitmap definition.
byid={v:k for k,v in resources.items()}
svgdefs='<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute;overflow:hidden" aria-hidden="true"><defs>'+''.join(f'<image id="{name}" href="{byid[key[0]]}" width="{key[1]}" height="{key[2]}"/>' for key,name in defs.items())+'</defs></svg>'
variables=':root{'+''.join(f'--{name}:url("{data}");' for data,name in resources.items())+'}'
s=s.replace('</style>',variables+'</style>',1).replace('<body>','<body>'+svgdefs,1)
target.write_text(s)
print('Pages:',s.count('<article>'),'Embedded unique assets:',len(resources),'Size MB:',round(target.stat().st_size/1024**2,2))
print('Output:',target.resolve())
