import chess, chess.engine, json
# title, ECO, side offering the gambit, first training ply (zero based), idea, continuations
books=[]
def book(name,eco,color,start,intro,*lines):
    for title,moves,note in lines:
        b=chess.Board()
        san=[]
        try:
            for token in moves.split():
                m=b.parse_san(token)
                san.append(b.san(m))
                b.push(m)
        except Exception:
            print(name,title,token,b.fen());raise
        books.append(dict(name=name+" Gambit",eco=eco,color=color,start=start,intro=intro,title=title,moves=san,note=note))
book("King's","C33","w",2,"Offer the f-pawn to pull Black’s e-pawn away from the center. The open f-file can become a highway for your rook.",
("Accepted · King’s Knight","e4 e5 f4 exf4 Nf3 g5 h4 g4 Ne5 Nf6 d4 d6 Nd3 Nxe4 Bxf4","Nf3 stops the queen check on h4. Challenge the pawn chain with h4, then use the tempo on the knight to build a center."),
("Falkbeer Countergambit","e4 e5 f4 d5 exd5 e4 d3 Nf6 dxe4 Nxe4 Nf3 Bc5","Black strikes back with d5. Take on d5 first. The advanced e-pawn cramps your knight until d3 undermines it."),
("Trap · The exposed king","e4 e5 f4 exf4 Bc4 Qh4+ Kf1 d5 Bxd5 g5 Bxb7 Bxb7","The bishop gambit allows a check. Kf1 keeps the king off the open e-file. Taking on b7 is greedy and costs a bishop."))
book("Queen's","D20","w",2,"Trade a flank pawn for influence over d5. If Black accepts, build the center and recover the pawn with your bishop.",
("Accepted · Classical","d4 d5 c4 dxc4 Nf3 Nf6 e3 e6 Bxc4 c5 O-O a6 Qe2","Nf3 discourages e5. The quiet e3 opens a path for the bishop to recapture on c4 before castling."),
("Declined · Orthodox","d4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 Nbd7 Rc1 c6 Bd3","Pin the f6-knight and bring the rook to the c-file. Black prepares to free the light bishop with a pawn break."),
("Trap · The greedy pawn","d4 d5 c4 dxc4 e3 b5 a4 c6 axb5 cxb5 Qf3","Black tries to hold c4. Undermine b5 with a4. The queen on f3 attacks the rook on a8 across the newly opened diagonal."))
book("Evans","C51","w",6,"Give up the b-pawn to dislodge the bishop from c5 and gain time for c3 and d4.",
("Accepted · Main line","e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3 Ba5 d4 exd4 O-O d6 cxd4","Hit the bishop with c3 and open the center. Castle quickly so your rook can join the attack."),
("Declined","e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bb6 a4 a6 Nc3 Nf6 Nd5","Gain space on the queenside with a4. A knight on d5 puts pressure on b6 and f6."))
book("Smith-Morra","B21","w",4,"Offer c3 against the Sicilian. The exchange clears both the c-file and d-file for active rooks.",
("Accepted · Classical","e4 c5 d4 cxd4 c3 dxc3 Nxc3 Nc6 Nf3 d6 Bc4 e6 O-O Nf6 Qe2 Be7 Rd1","Develop both knights, aim the bishop at f7 and put the rook opposite the queen on d8."),
("Trap · Siberian","e4 c5 d4 cxd4 c3 dxc3 Nxc3 Nc6 Nf3 e6 Bc4 Qc7 O-O Nf6 Qe2 Ng4 h3 Nd4 Nxd4 Qh2#","Watch Black’s queen on c7. The knight on d4 deflects the defender of h2. White should avoid h3 and guard the diagonal."))
book("Danish","C21","w",4,"Spend one or two pawns to open the long diagonals. Your bishops need immediate targets before Black develops.",
("Schlechter Defense","e4 e5 d4 exd4 c3 dxc3 Bc4 cxb2 Bxb2 d5 Bxd5 Nf6 Bxf7+ Kxf7 Qxd8 Bb4+ Qd2 Bxd2+ Nxd2","Black gives material back with d5. The apparent queen win on d8 allows Bb4+, a skewer that restores the balance."),
("Single pawn","e4 e5 d4 exd4 c3 dxc3 Nxc3 Nc6 Nf3 Bb4 Bc4 d6 O-O","Recapture with the knight to keep the b-pawn. Focus on rapid development and king safety."))
book("Budapest","A52","b",3,"Challenge c4 with an immediate e5. Use an active knight and bishop to regain the pawn on e5.",
("Adler Variation","d4 Nf6 c4 e5 dxe5 Ng4 Nf3 Bc5 e3 Nc6 Be2 Ngxe5 O-O O-O","Bc5 puts pressure on f2. Add another attacker with Nc6 before recovering on e5."),
("Trap · Smothered mate","d4 Nf6 c4 e5 dxe5 Ng4 Bf4 Nc6 Nf3 Bb4+ Nbd2 Qe7 a3 Ngxe5 axb4 Nd3#","Qe7 pins the e-pawn to the king. Taking the bishop lets the knight land on d3 with mate."))
book("Benko","A57","b",5,"Offer the b-pawn to open long-term queenside pressure. A bishop on g7 and rooks on the a- and b-files work together.",
("Fully accepted","d4 Nf6 c4 c5 d5 b5 cxb5 a6 bxa6 Bxa6 Nc3 d6 e4 Bxf1 Kxf1 g6","Trade on f1 to take away castling rights. Prepare Bg7 to attack the queenside from a distance."),
("Half accepted","d4 Nf6 c4 c5 d5 b5 cxb5 a6 e3 g6 Nc3 Bg7 Nf3 O-O","If White declines a6, develop the dark bishop and castle. Keep the option of taking on b5."))
book("Englund","A40","b",1,"An offbeat and risky reply to d4. Attack e5 and learn how White can neutralize the early queen sortie.",
("White’s defense","d4 e5 dxe5 Nc6 Nf3 Qe7 Bf4 Qb4+ Bd2 Qxb2 Nc3 Bb4 Rb1 Qa3 Nd5","White develops with tempo by Nc3 and Rb1. Nd5 threatens a fork on c7 and exposes the cost of pawn hunting."),
("Trap · Back rank","d4 e5 dxe5 Nc6 Nf3 Qe7 Bf4 Qb4+ Bd2 Qxb2 Bc3 Bb4 Qd2 Bxc3 Qxc3 Qc1#","Bc3 blocks the queen’s retreat but permits a pin. Deflect the queen from d1, then invade on c1."))
book("Scotch","C44","w",6,"Develop the bishop with a threat on f7 instead of immediately recovering the d-pawn.",
("Two Knights","e4 e5 Nf3 Nc6 d4 exd4 Bc4 Nf6 e5 d5 Bb5 Ne4 Nxd4 Bd7 Bxc6 bxc6 O-O","Drive the knight away with e5. Black counters by attacking the bishop with d5."),
("Italian transposition","e4 e5 Nf3 Nc6 d4 exd4 Bc4 Bc5 c3 Nf6 cxd4 Bb4+ Bd2 Bxd2+ Nbxd2","Use c3 to rebuild the center and answer the bishop check by developing another piece."))
book("Stafford","C42","b",5,"A speculative knight offer in the Petrov. Black trades a pawn for quick development and threats against f2.",
("Safe defense","e4 e5 Nf3 Nf6 Nxe5 Nc6 Nxc6 dxc6 d3 Bc5 Be2 h5 c3","White can blunt the attack with d3 and Be2. The open d-file helps Black develop quickly."),
("Trap · Queen sacrifice","e4 e5 Nf3 Nf6 Nxe5 Nc6 Nxc6 dxc6 d3 Bc5 Bg5 Nxe4 Bxd8 Bxf2+ Ke2 Bg4#","The knight can move despite the pin. After White grabs the queen, force the king to e2 and deliver mate with Bg4."))
book("Vienna","C29","w",4,"Prepare f4 with the queen’s knight already developed. The e4-pawn has extra support.",
("Main line","e4 e5 Nc3 Nf6 f4 d5 fxe5 Nxe4 Nf3 Be7 d4 O-O Bd3","Black’s central counterstrike is the critical test. Hold e5 with d4 and develop with tempo against e4."),
("Accepted","e4 e5 Nc3 Nf6 f4 exf4 e5 Ng8 Nf3 d6 d4 dxe5 Qe2","Push e5 to drive the knight back. A queen on e2 pins the pawn and helps recover material."))
book("Albin Counter","D08","b",3,"Answer the Queen’s Gambit by offering a central pawn. The advanced d4-pawn restricts the knight on b1.",
("Main line","d4 d5 c4 e5 dxe5 d4 Nf3 Nc6 g3 Be6 Nbd2 Qd7 Bg2 O-O-O","Protect d4 with Nc6. Develop the bishop and queen so the king can castle long."),
("Trap · Lasker","d4 d5 c4 e5 dxe5 d4 e3 Bb4+ Bd2 dxe3 Bxb4 exf2+ Ke2 fxg1=N+ Rxg1 Bg4+","The passed pawn promotes to a knight with check. The follow-up on g4 skewers the king and queen."))
book("Blackmar-Diemer","D00","w",2,"Give up the e-pawn and use f3 to clear the f-file for attacking play.",
("Teichmann Defense","d4 d5 e4 dxe4 Nc3 Nf6 f3 exf3 Nxf3 Bg4 h3 Bxf3 Qxf3 c6 Be3","Challenge the pin with h3. If Black exchanges on f3, the queen develops toward the kingside."))
book("Halloween","C47","w",6,"A high-risk knight sacrifice. Practice using pawn advances to chase both enemy knights away from the center.",
("Knight chase","e4 e5 Nf3 Nc6 Nc3 Nf6 Nxe5 Nxe5 d4 Ng6 e5 Ng8 Bc4 d5 Bxd5","Push d4 and e5 with tempo. White has space but is down a piece and needs fast attacking play."))
book("Wing","B20","w",2,"Use the b-pawn to lure the Sicilian c-pawn away from d4.",
("Accepted","e4 c5 b4 cxb4 a3 d5 exd5 Qxd5 Nf3 e5 axb4 Bxb4 c3","Black hits the center before taking a second pawn. Use c3 with tempo against the bishop."))
book("From’s","A02","b",1,"Counter Bird’s Opening by opening lines toward the weakened white king.",
("Lasker Variation","f4 e5 fxe5 d6 exd6 Bxd6 Nf3 g5 d4 g4 Ne5 Bxe5 dxe5 Qxd1+ Kxd1 Nc6","The bishop aims at h2. Advance the g-pawn to chase the knight guarding that square."))
# Rookline experiments. These are study names, not historical novelty claims.
book("Lantern","A07","w",8,"Borrow the Queen’s Gambit idea from a Réti setup. Offer c4 only after castling. Black’s king on e8 makes a quick queen check possible.",
("Experiment · Réti crossover","Nf3 d5 g3 Nf6 Bg2 e6 O-O Be7 c4 dxc4 Qa4+ c6 Qxc4 b5 Qc2","The check on a4 buys time to recover c4. Watch for b5 chasing the queen. If Black declines, d4 can lead to a Catalan structure."))
book("Bell Tower","C77","w",10,"Try an Evans-style pawn offer in the Spanish. The bishop already sits on a4. Black can accept with check, so plan your reply first.",
("Experiment · Spanish diversion","e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 d3 Bc5 b4 Bxb4+ c3 Ba5 Bxc6 dxc6 Qc2","Block the check with c3 and attack the bishop at once. Trading on c6 doubles Black’s pawns but gives Black the bishop pair."))
book("Crosswind","D00","b",9,"Against the London, prepare e5 with f6. The pawn invites dxe5, pulling White’s d-pawn away from the center before you chase the bishop.",
("Experiment · London counterstrike","d4 d5 Bf4 c5 e3 Nc6 c3 f6 Nf3 e5 dxe5 g5 Bg3 g4 Nh4 fxe5","Play g5 and g4 with tempo. The f-pawn can recover e5, but your king is exposed. Watch for checks on the light squares."))
book("Undertow","A29","b",7,"Reverse the Danish idea against the English. Offer c6 to divert the pawn on d5 and open a square for your queen’s knight.",
("Experiment · Reversed Danish","c4 e5 Nc3 Nf6 g3 d5 cxd5 c6 dxc6 Nxc6 Bg2 Bc5 Nf3 O-O","The knight develops with a capture. The bishop eyes f2. Castle quickly because White has an extra pawn if the attack fades."))
book("Rookfall","B31","w",8,"An extreme Rossolimo experiment. Pushing b4 opens the long diagonal to your rook. The pawn capture is tempting but Black can take much more.",
("Experiment · Rook sacrifice","e4 c5 Nf3 Nc6 Bb5 g6 O-O Bg7 b4 Bxa1 c3 a6 Bc4 cxb4","Black can ignore b4 and take the rook on a1. The c-pawn then cuts off the bishop. Study the refutation before risking this in a game."))
def opening(name,eco,color,idea,moves,plan):
    book(name,eco,color,int(color=='b'),idea,("Main study",moves,plan))
    books[-1].update(name=name,opening=True)
opening("Italian Game","C50","w","Develop with Nf3 and Bc4. The bishop looks at f7, the pawn defended only by the king.","e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O Re1 a6 Bb3","Build the center patiently. The rook supports e4 so you can prepare d4. Retreat the bishop to b3 before the queenside expands.")
opening("Ruy Lopez","C84","w","Put pressure on the knight that protects e5. The threat to the pawn matters more than taking it immediately.","e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3","Keep the bishop pair and make room on c2 for the bishop. Prevent a pin with h3 before pushing d4.")
opening("London System","D02","w","Bring the dark bishop out before e3 closes the diagonal. Build a sturdy d4, e3 and c3 triangle.","d4 d5 Bf4 Nf6 e3 c5 c3 Nc6 Nd2 e6 Ngf3 Bd6 Bg3 O-O Bd3","Keep control of e5. If Black exchanges on g3, recapturing with the h-pawn opens the rook’s file.")
opening("English Opening","A25","w","Control d5 from the flank. A knight on c3 and bishop on g2 add pressure without committing the d-pawn.","c4 e5 Nc3 Nc6 g3 g6 Bg2 Bg7 d3 d6 Nf3 Nge7 O-O O-O Rb1","The rook supports b4. Look for space on the queenside while Black tries to expand with f5.")
opening("Catalan Opening","E04","w","Combine a d4 center with a long-range bishop on g2. Give the bishop a clear path by moving the f3-knight at the right time.","d4 Nf6 c4 e6 Nf3 d5 g3 Be7 Bg2 O-O O-O dxc4 Qc2 a6 Qxc4","Use the queen to regain c4. Keep pressure on the long diagonal before Black can finish developing the queenside.")
opening("Scotch Game","C45","w","Trade a central pawn early to clear lines for your pieces. Recapture with the knight and contest the center.","e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bc5 Be3 Qf6 c3 Nge7 Bc4 O-O O-O","The bishop and c-pawn defend d4. Finish development before starting a kingside attack.")
opening("Sicilian Defense","B90","b","Answer e4 with the c-pawn to create an asymmetric game. Trade on d4 to open the c-file for your rook.","e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5 Nb3 Be6","The Najdorf move a6 stops a piece from landing on b5. Gain time against the knight with e5, then watch the weak d5 square.")
opening("Caro-Kann Defense","B12","b","Support d5 with c6 so you can attack the center and develop your light bishop before playing e6.","e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 c5 O-O Nc6 Be3 cxd4","The c-pawn attacks the base of White’s chain. Add a knight on c6 and put more pressure on d4.")
opening("French Defense","C02","b","Challenge e4 with d5. When White pushes past, strike at d4 with c5 instead of attacking the front of the chain.","e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6 a3 Nh6 b4 cxd4","The queen attacks d4 and b2. The knight can travel from h6 to f5, adding pressure to the center.")
opening("King’s Indian Defense","E90","b","Let White build a broad pawn center. Prepare a counterattack with a bishop on g7, a safe king and a timely e5.","d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6 d5 Ne7","The retreat to e7 keeps the knight active and helps prepare f5. White will try to open the queenside first.")
opening("Nimzo-Indian Defense","E20","b","Control e4 by pinning the knight on c3. Trading the bishop can weaken White’s pawn structure.","d4 Nf6 c4 e6 Nc3 Bb4 e3 O-O Bd3 d5 Nf3 c5 O-O Nc6","Finish development and attack d4. Keep the pin until exchanging on c3 brings a concrete benefit.")
opening("Slav Defense","D10","b","Defend d5 with the c-pawn. Keep the diagonal open for the bishop on c8.","d4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5 e3 e6 Bxc4 Bb4","White’s a4 prevents b5. Develop the bishop to f5 before e6, then pin the knight on c3.")
# Attacking side, ply before the mistake, and the defensive idea.
traps = {
    "The exposed king": ("b", 10, "Leave the b7-pawn alone. Develop the knight to support the bishop on d5."),
    "The greedy pawn": ("w", 5, "Give the c4-pawn back and challenge the center before White can undermine the queenside."),
    "Siberian": ("b", 16, "Attack the queen on c7 with the knight. This breaks the pressure on h2 without weakening the king."),
    "Smothered mate": ("b", 14, "Remove the knight on e5 before it can deliver mate on d3."),
    "Back rank": ("b", 10, "Develop the knight to c3. Keep the bishop on d2 and prepare to chase the queen with Rb1."),
    "Queen sacrifice": ("b", 10, "Develop the bishop on e2 so it can defend g4. Avoid the misleading pin on the f6-knight."),
    "Lasker": ("b", 10, "Remove the advanced pawn before it can capture on f2 with check."),
}
print(len(books),'legal lines',flush=True)
cache={}
with chess.engine.SimpleEngine.popen_uci('engine/stockfish.exe') as eng:
    eng.configure({'Threads':1,'Hash':32})
    for line in books:
        b=chess.Board()
        line['checks']=[]
        for move in [None]+line['moves']:
            if move:b.push_san(move)
            if b.fen() not in cache:
                info=eng.analyse(b,chess.engine.Limit(depth=11))
                cache[b.fen()]=[info['score'].white().score(mate_score=10000), b.san(info['pv'][0]) if info.get('pv') else None]
            line['checks'].append(cache[b.fen()])
    for line in books:
        if not line['title'].startswith('Trap · '):continue
        attacker,ply,note=traps[line['title'].split(' · ')[1]]
        b=chess.Board()
        for move in line['moves'][:ply]:b.push_san(move)
        assert b.turn == (attacker=='b')
        move=line['checks'][ply][1]
        assert move!=line['moves'][ply]
        b.push_san(move)
        info=eng.analyse(b,chess.engine.Limit(depth=11))
        after=[info['score'].white().score(mate_score=10000),b.san(info['pv'][0])]
        print(attacker,ply,move,after)
        line['trap']=dict(attacker=attacker,ply=ply,move=move,after=after,note=note)
print(len(cache),'positions evaluated plus',len(traps),'defenses')
with open('data/openings.json','w',encoding='utf8') as f:json.dump(books,f,ensure_ascii=False,indent=1)