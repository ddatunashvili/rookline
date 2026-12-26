"""Stream a small, theme-balanced slice of the Lichess CC0 database."""
import chess, csv, io, json, urllib.request, zstandard, collections
themes="fork pin skewer discoveredAttack mateIn1 mateIn2 mateIn3 deflection attraction backRankMate hangingPiece sacrifice".split()
counts=collections.Counter()
out=[]
with urllib.request.urlopen("https://database.lichess.org/lichess_db_puzzle.csv.zst",timeout=60) as source:
 reader=zstandard.ZstdDecompressor().stream_reader(source)
 for i,row in enumerate(csv.reader(io.TextIOWrapper(reader))):
    if i>500000: break
    if row[0]=='PuzzleId': continue
    uid,fen,moves,rating,dev,pop,plays,tags,url=row[:9]
    if int(pop)<80 or int(plays)<50 or int(dev)>100:continue
    matches=[t for t in themes if t in tags.split()]
    if not matches:continue
    bucket=min(matches,key=counts.__getitem__)
    if counts[bucket]>=500: continue
    board=chess.Board(fen)
    if not board.is_valid():continue
    try:
        for move in moves.split():board.push_uci(move)
    except ValueError:continue
    if any(t.startswith("mateIn") for t in matches) and not board.is_checkmate(): continue
    if len(moves.split())%2:continue
    out.append(dict(id=uid,fen=fen,moves=moves.split(),rating=int(rating),themes=matches))
    counts[bucket]+=1
    if len(out)==500*len(themes):break
print(len(out),counts)
with open('data/puzzles.json','w') as f:json.dump(out,f,separators=(',',':'))
