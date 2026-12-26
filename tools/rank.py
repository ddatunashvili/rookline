"""Rebuild comparisons after sample.py and openings.py. Sequential, one engine thread."""
import gzip, json, chess, chess.engine, sys
from collections import Counter, defaultdict
lines=json.load(open('data/openings.json',encoding='utf-8'))
first={}
for i,line in enumerate(lines):
    if line.get('opening'):continue
    first.setdefault(line['name'],i)
if '--engine' in sys.argv:
    stats=[]
    with chess.engine.SimpleEngine.popen_uci('engine/stockfish.exe') as engine:
        engine.configure({'Threads':1,'Hash':32})
        for i in first.values():
            l=lines[i]
            prefix=l['moves'][:l['start']+1]
            b=chess.Board()
            for move in prefix:b.push_san(move)
            engine.configure({'Clear Hash':None})
            r=engine.analyse(b,chess.engine.Limit(depth=17))
            pv=[]
            for m in r['pv'][:6]:
                pv.append(b.san(m))
                b.push(m)
            cp=r['score'].pov(l['color']=='w').score(mate_score=10000)
            print(i,l['name'],cp,pv,flush=True)
            stats.append(dict(index=i,prefix=prefix,cp=cp,pv=pv))
    json.dump(stats,open('dist/evals.json','w'))
else:
    stats=json.load(open('dist/evals.json'))
    lookup={tuple(row['prefix']):row for row in stats}
    for row in stats:row['counts']={speed:[0,0,0] for speed in ['All','Blitz','Rapid','Bullet','Classical','Other']}
    lengths={len(p) for p in lookup}
    total=Counter()
    with gzip.open('dist/prefixes.gz','rt',encoding='ascii') as games:
        for game in games:
            speed,result,*moves=game.split()
            total[speed]+=1
            for size in lengths:
                if size>len(moves):continue
                row=lookup.get(tuple(moves[:size]))
                if not row:continue
                idx=1 if result=='d' else 0 if result==lines[row['index']]['color'] else 2
                for group in ['All',speed]:row['counts'][group][idx]+=1
    print(total)
    assert sum(total.values())==1000000
    for r in stats:print(lines[r['index']]['name'],r['counts']['All'])
    json.dump(dict(sample=total,month='November 2026',rows=stats),open('data/rankings.json','w'),indent=1)