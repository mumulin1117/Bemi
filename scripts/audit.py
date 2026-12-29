"""在复制前检查交接文件，推送前检查 Git 暂存内容。只打印命中路径和规则编号。"""
import re
from pathlib import Path
import sys
import shutil
import subprocess

deny = re.compile(r'(^|/)(\.git|\.npmrc.*|\.yarnrc.*|\.env.*|\.netrc|\.ssh|\.aws|\.gnupg|\.docker|id_(rsa|dsa|ed\d+|ecdsa).*|.*(credential[s]?\b|secret|passwd|password|api[-_]?key|access[-_]?token|private[-_]?key|auth\.json|GoogleService-Info\.plist).*|.*\.(env|pem|p8|key|crt|der|p12|pfx|jks|cer|keystore|keychain.*|mobileprovision|provisionprofile|db[0-9-]*.*|sqlite.*|mdb|realm.*|rdb|sql.*|dump|bak|zip|gz|tar|7z|rar|ipa))($|/)', re.I)
patterns = [
    rb'-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----|PuTTY-User-Key-File-[0-9]:|SQLite format 3\x00',
    rb'(?:gh[pousr]_|github_pat_|xox[baprs]-|sk-(?:live-|proj-)?|AIza|npm_|figd_)[A-Za-z0-9_\-]{16,}',
    rb"\b(?:AKIA|ASIA)[A-Z0-9]{16}\b",
    rb'\beyJ[\w-]{10,}\.[\w-]{10,}\.[\w-]{10,}',
    rb'\b(?:https?|mongodb|postgres(?:ql)?|redis|mysql)://[^\s/@:]+:[^\s/@]+@',
    rb"""(?i)(?:api[-_]?key|password|passwd|_authToken|access[-_]?token|client[-_]?secret|private[-_]?key|secret[-_]?key)\b["']?\s*[:=]\s*["'][^"'\s$]{5,}["']""",
    rb'(?i)\b(?:bearer|basic) [a-z0-9+/_=-]{16,}',
]
checks = [re.compile(pattern) for pattern in patterns]
files = []
source = None
if len(sys.argv) > 1:
    source = Path(sys.argv[1]).resolve()
    for file in sorted(source.rglob('*')):
        name = file.relative_to(source).as_posix()
        if file.is_symlink() or deny.search(name):
            print('排除', name)
            continue
        if file.is_file():
            files.append((name, file.read_bytes()))
else:
    entries = subprocess.check_output(['git','ls-files','-s','-z']).split(b'\0')
    for entry in entries:
        if not entry:
            continue
        meta, path = entry.split(b'\t',1)
        mode, oid, stage = meta.split()
        if not mode.startswith(b'100') or stage != b'0' or deny.search(path.decode()):
            sys.exit('禁止入仓 ' + path.decode())
        files.append((path.decode(),subprocess.check_output(['git','cat-file','blob',oid])))
hits = 0
for name, data in files:
    for index, check in enumerate(checks):
        if check.search(data):
            print(name, '规则', index + 1)
            hits += 1
print('文件', len(files), '敏感 grep', hits)
if hits:
    sys.exit(1)
if source:
    for name, data in files:
        target = Path('handover') / name
        target.parent.mkdir(parents=True,exist_ok=True)
        if name.endswith('SHA256SUMS.txt'):
            data = b''.join(row for row in data.splitlines(True) if not deny.search(row.decode().strip()[66:]))
        target.write_bytes(data)
        shutil.copymode(source/name,target)
