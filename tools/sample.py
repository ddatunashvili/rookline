"""Stream the first million decisive or drawn results. Cache anonymized openings only."""
import io, re, urllib.request, gzip, zstandard
from pathlib import Path
url='https://database.lichess.org/standard/lichess_db_standard_rated_2026-11.pgn.zst'
path=Path('dist/prefixes.gz')
tags=re.compile(rb'^\[(Event|Result) "([^"]+)"\]')
moves=re.compile(rb'(?:^| )\d+\.{1,3} ([^ {]+)')
speeds={b'Blitz':b'Blitz',b'Rapid':b'Rapid',b'Bullet':b'Bullet',b'Classical':b'Classical'}
n=0
with urllib.request.urlopen(url, timeout=60) as stream, gzip.open(path,'wb',compresslevel=1) as sink:
  lines=io.BufferedReader(zstandard.ZstdDecompressor().stream_reader(stream),buffer_size=1<<20)
  for line in lines:
    if line.startswith(b'[Event '):
      result=None
      speed=speeds.get(line.split()[2],b'Other')
    elif line.startswith(b'[Result '):
      result={b'1-0':b'w',b'0-1':b'b',b'1/2-1/2':b'd'}.get(line.split(b'"')[1])
    elif line.startswith(b'1. ') and result:
      # Clock comments and optional engine annotations vary in length.
      ply=re.sub(rb'\{[^}]*\}|\d+\.+',b'',line[:1000]).split()
      prefix=[m.rstrip(b'!?') for m in ply[:12] if m not in (b'1-0',b'0-1',b'1/2-1/2')]
      sink.write(b' '.join([speed,result]+prefix)+b'\n')
      n+=1
      if n%100000==0:print(n,flush=True)
      if n==1000000:break
assert n==1000000