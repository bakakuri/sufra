"""The built-in courses, from the .txt files here, as JSON for the site (/data/langs) and the app (assets/langs)."""
import glob, json, os
here = os.path.dirname(os.path.abspath(__file__))
for f in sorted(glob.glob(os.path.join(here, '*.txt'))):
    L = open(f, encoding='utf-8').read().split('\n'); c = None; cur = None
    for l in L:
        if l.startswith('# '):
            code, name, flag, voice = l[2:].split('|'); c = {'code': code, 'name': name, 'flag': flag, 'voice': voice, 'lessons': []}
        elif l.startswith('## '):
            cur = {'key': f"{c['code']}-{len(c['lessons']) + 1}", 'level': 'A1', 'title': l[3:].strip(), 'grammar': '', 'items': []}; c['lessons'].append(cur)
        elif l.startswith('! '): cur['grammar'] = l[2:].strip()
        elif l[:2] in ('w ', 'p '):
            t, ph, tr = l[2:].split('|'); cur['items'].append({'k': l[0], 't': t.strip(), 'ph': ph.strip(), 'tr': tr.strip()})
    s = json.dumps(c, ensure_ascii=False, separators=(',', ':'))
    for out in (here, os.path.join(here, '..', '..', 'mobile', 'assets', 'langs')):
        os.makedirs(out, exist_ok=True); open(os.path.join(out, c['code'] + '.json'), 'w', encoding='utf-8').write(s)
    print(c['code'], len(c['lessons']), len(s))
