import re,json,sys
D={}
for i in json.load(open(sys.argv[1])):
 n=i['name'].strip(); t=i['tags'].lower()
 if n.startswith('BDPST ROCK'):n='BDPST ROCK'
 if '103.9' in n and 'rock' in n.lower():n='Rock FM 103.9'
 k=n.casefold()
 r=2 if re.search('rock|metal|droid radio',k) else int(bool(re.search('rock|metal|blues|alternative rock',t)))
 s=D.setdefault(k,dict(n=n,r=r,u=[],t=t))
 s['r']=max(s['r'],r)
 for u in [i['url_resolved'],i['url']]:
  if u.startswith(('https://','http://')) and u not in s['u']:s['u'].append(u)
a=sorted([s for s in D.values() if s['u']],key=lambda s:(-s['r'],s['n'].lower()))
for s in a:
 s['u'].sort(key=lambda u:('m3u' in u or 'pls' in u or 'flac' in u.lower() or 'HiFi' in u, '192k' not in u, 'icast.connectmedia.hu/5301/live.mp3' not in u,not u.startswith('https')))
print(len(a),sum(bool(s['r']) for s in a),[s['n'] for s in a if s['r']])
open('assets/stations.js','w').write('const stations='+json.dumps(a,ensure_ascii=False)+';')
