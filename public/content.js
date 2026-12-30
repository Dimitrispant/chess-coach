// Teaching content. g: info = read, squares = tap squares, take = capture all pawns, move = find a move in a.
const START='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const LESSONS=[
// ----- stage 0: complete beginner
['The board and the goal',[
 {f:START,g:'info',t:'Two armies of 16 face each other. White always moves first, then the players take turns, one move each. You win by checkmate: attacking the enemy king so that it cannot escape. Everything else is a way to get there.'},
 {f:'8/8/8/8/8/8/8/8 w - - 0 1',g:'squares',a:['e4','b7','g2'],t:'Every square has a name: the letter at the bottom, then the number on the left. Tap the squares as I call them.'}]],
['The rook',[
 {f:'8/8/8/3p2p1/8/8/3R4/8 w - - 0 1',g:'take',t:'Rooks move any distance in a straight line: forward, back or sideways. They capture by landing on an enemy piece. Take both pawns.'},
 {f:'8/1p4p1/8/8/8/8/1R4p1/8 w - - 0 1',g:'take',t:'A rook cannot jump over pieces. Three captures in a row clear this board.'}]],
['The bishop',[{f:'8/2p5/8/p7/5p2/8/8/2B5 w - - 0 1',g:'take',t:'Bishops move any distance diagonally, so each one stays on its own colour for the whole game. Take all three pawns.'}]],
['The queen',[{f:'8/8/3p2p1/8/8/8/2p5/3Q4 w - - 0 1',g:'take',t:'The queen moves like a rook and a bishop combined. She is the strongest piece. Take all three pawns.'}]],
['The knight',[
 {f:'8/8/2p5/4p3/8/5p2/8/6N1 w - - 0 1',g:'take',t:'Knights move in an L: two squares one way, then one to the side. They are the only piece that jumps over others. Take all three pawns.'},
 {f:'8/8/8/8/3N4/3p4/8/8 w - - 0 1',g:'take',t:'The square right beside a knight is awkward to reach. It takes three jumps. Find a route to the pawn.'}]],
['The king',[{f:'8/8/8/3p4/8/4K3/8/8 w - - 0 1',g:'take',t:'The king moves one square in any direction and may never step onto an attacked square. A pawn attacks diagonally, so walk around the squares it guards and take it.'}]],
['The pawn',[
 {f:'8/8/8/8/8/8/4P3/8 w - - 0 1',g:'move',a:['e4'],t:'Pawns move straight ahead one square. From their starting square they may go two. Push this pawn two squares.'},
 {f:'8/8/8/3pp3/4P3/8/8/8 w - - 0 1',g:'move',a:['exd5'],t:'Pawns capture differently from how they move: one square diagonally forward. This pawn is blocked, but it can capture.'},
 {f:'4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 2',g:'move',a:['exd6'],t:'En passant: Black just pushed a pawn two squares to land beside yours. For this one move you may capture it as if it had moved only one. Do it.'},
 {f:'8/4P3/8/8/8/8/8/8 w - - 0 1',g:'move',a:['e8=Q'],t:'A pawn that reaches the far end becomes another piece, nearly always a queen. Promote it.'},
 {f:'8/4P1k1/3q4/8/8/8/8/6K1 w - - 0 1',g:'move',a:['e8=N'],t:'Now and then a queen is not the best choice. Which promotion attacks the king and queen at the same time?',ok:'The knight gives check and wins the queen next move.'}]],
['Castling',[
 {f:'r3k2r/pppqbppp/2npbn2/4p3/4P3/2NPBN2/PPPQBPPP/R3K2R w KQkq - 0 8',g:'move',a:['O-O'],t:'Castling tucks your king away and brings a rook into play in one move. The king goes two squares towards a rook, and the rook hops over it. Castle on the short side: move the king to g1.'},
 {f:'r3k2r/pppqbppp/2npbn2/4p3/4P3/2NPBN2/PPPQBPPP/R3K2R w KQkq - 0 8',g:'move',a:['O-O-O'],t:'You can also castle on the long side. Move the king to c1.'},
 {f:'r3k2r/ppp2ppp/8/8/2b5/8/PPP2PPP/R3K2R w KQ - 0 12',g:'move',a:['O-O-O'],t:'You cannot castle if the king or that rook has moved, if you are in check, or if the king would cross or land on an attacked square. The black bishop spoils one side here. Castle on the other.',ok:'The bishop on c4 covers f1, which the king would have to cross on the short side.'}]],
['Getting out of check',[
 {f:'6k1/5ppp/8/8/8/8/3B1PPP/4r1K1 w - - 0 1',g:'move',a:['Bxe1'],t:'Your king is attacked, which is called check. You must deal with it at once. The first way is to capture the attacker.'},
 {f:'6k1/5ppp/8/8/8/2N5/4BPPP/2r3K1 w - - 0 1',g:'move',a:['Nd1'],t:'The second way is to put a piece in between. Choose the piece that leaves nothing else unprotected.'},
 {f:'6k1/5ppp/8/8/8/7P/5PP1/2r3K1 w - - 0 1',g:'move',a:['Kh2'],t:'The third way is to move the king to safety. The pawn on h3 has made room for it.'}]],
['Checkmate and stalemate',[
 {f:'6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1',g:'move',a:['Rd8#'],t:'Checkmate is check with no way out, and it wins the game. The black king is boxed in by its own pawns. Deliver mate.',ok:'This is the back rank mate. A spare pawn move such as h3 prevents it.'},
 {f:'7k/8/5K2/8/8/8/8/6Q1 w - - 0 1',g:'move',a:['Qg7#'],t:'A queen protected by her king can give mate right next to the enemy king. Find it.'},
 {f:'7k/8/6K1/8/8/8/8/5Q2 w - - 0 1',g:'move',a:['Qf8#'],t:'Take care: if the other side has no legal move but is not in check, it is stalemate and the game is drawn. Give mate here, and avoid Qf7.'}]],
['What pieces are worth',[{f:'6k1/5ppp/4p3/b2n4/8/8/5PPP/R2R2K1 w - - 0 1',g:'move',a:['Rxa5'],t:'A pawn is worth about 1, a knight or bishop 3, a rook 5 and a queen 9. Before you capture, check whether the piece is protected. One of these two captures is free.',ok:'The bishop had no defender. The knight is guarded by a pawn, so taking it would cost a rook for a knight.'}]],
// ----- stage 1: beginner
['Forks, pins and skewers',[
 {f:'r3k3/5ppp/8/3N4/8/8/5PPP/4K3 w - - 0 1',g:'move',a:['Nc7+'],t:'A fork attacks two things at once. Attack the king and the rook with your knight.',ok:'Black must move the king, and then you take the rook.'},
 {f:'4k3/8/8/4n3/8/8/8/R5K1 w - - 0 1',g:'move',a:['Re1'],t:'A pin freezes a piece because something more valuable stands behind it. Pin the knight to its king.',ok:'The knight cannot legally move while the rook looks through it at the king.'},
 {f:'4q3/8/8/4k3/8/8/8/R5K1 w - - 0 1',g:'move',a:['Re1+'],t:'A skewer is a pin in reverse: the valuable piece is in front and must move away. Win the queen.'},
 {f:'3q2k1/5ppp/8/8/8/3B4/5PPP/3R2K1 w - - 0 1',g:'move',a:['Bxh7+'],t:'In a discovered attack, one piece moves away and opens a line for another. Your rook is aiming at the queen through your bishop. Move the bishop with check.',ok:'Black has to answer the check, and then the rook takes the queen.'}]],
['How to start a game',[
 {f:START,g:'move',a:['e4','d4','Nf3','c4'],t:'Good openings do three things: take space in the centre, bring out pieces, and get the king safe. Start by claiming the centre with a pawn.'},
 {f:'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2',g:'move',a:['Nf3','Nc3','Bc4'],t:'Next, bring out a knight or bishop. Best of all is one that also attacks something.',ok:'Nf3 is the most popular choice here because it attacks the pawn on e5.'},
 {f:'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4',g:'move',a:['O-O'],t:'Your knight and bishop are out. Now get your king safe.',ok:'Try to castle in your first ten moves, and avoid moving the same piece twice without a reason.'}]],
['Keeping your pieces safe',[
 {f:'6k1/5pp1/3r3p/8/3N4/7P/1P3PP1/R5K1 w - - 0 1',g:'move',a:['Nf5','Nb5','Nf3','Ne2','Nc2','Nb3'],t:'Before every move, ask what the last enemy move attacks. Here the rook attacks your knight, and nothing protects it. Move the knight to a safe square.',ok:'Safe. Nf5 and Nb5 are strongest because they attack the rook as well.'},
 {f:'2r3k1/1p3pp1/p6p/8/3B4/1P2P3/P4PPP/6K1 w - - 0 1',g:'move',a:['h3','g3','h4','g4','Kf1','f3','f4'],t:'Black is threatening something nasty on your back row. Find the threat, then stop it.',ok:'Black wanted Rc1, which was mate. Giving the king an escape square with h3 is a good habit.'}]],
// ----- stage 2: improver
['Removing the defender',[{f:'6k1/pp3ppp/2n5/1B6/3b4/8/5PPP/3R2K1 w - - 0 1',g:'move',a:['Bxc6'],t:'Your rook attacks the bishop on d4, but a knight protects it. What happens if that knight disappears?',ok:'After Black recaptures, the rook takes the bishop and you are a piece up.'}]],
['Trapping a piece',[{f:'5rk1/5ppp/8/8/8/5N2/bPP2PPP/3R2K1 w - - 0 1',g:'move',a:['b3'],t:'The black bishop has grabbed a pawn and wandered far from home. Shut the door behind it.',ok:'The bishop cannot get out, and Ra1 will win it.'}]],
['Back rank tactics',[{f:'3r2k1/5ppp/8/8/4Q3/8/5PPP/4R1K1 w - - 0 1',g:'move',a:['Qe8+'],t:'The black king has no escape square, and only the rook guards the back row. Force that rook away, even at a high price.',ok:'After the rook takes the queen, your rook recaptures with mate. Giving up material to drag a piece somewhere is called a decoy.'}]],
['Trading when you are ahead',[{f:'4r1k1/5pp1/7p/8/8/2B5/5PPP/4R1K1 w - - 0 1',g:'move',a:['Rxe8+'],t:'When you are a piece up, trade pieces but keep pawns. Every trade makes your extra piece matter more. Make the trade.'}]],
['Pawn races and the opposition',[
 {f:'8/8/8/8/P6k/8/8/6K1 w - - 0 1',g:'move',a:['a5'],t:'Draw a square from the pawn to its last row. If the enemy king cannot step inside it, the pawn queens alone. Can you just run?',ok:'The king is one step too late.'},
 {f:'8/8/4k3/8/4K3/8/4P3/8 w - - 0 1',g:'move',a:['e3'],t:'Kings facing each other with one square between them are in opposition, and the side that must move has to give way. Use a pawn move to pass the turn to Black.',ok:'Now Black has to step aside, and your king gets through.'}]],
['The in-between move',[{f:'3r2k1/5pp1/7p/1n6/2P5/8/5PPP/3R2K1 w - - 0 1',g:'move',a:['Rxd8+'],t:'You can take the knight on b5, but look at what Black does then. Is there something to do first?',ok:'Taking the knight at once would allow mate on d1. Check first, then the knight falls.'}]],
// ----- stage 3: club player
['Rooks and open files',[
 {f:'2r2rk1/pp3ppp/4p3/3p4/3P4/4P3/PP3PPP/R4RK1 w - - 0 1',g:'move',a:['Rfc1','Rac1'],t:'Rooks need files without pawns. Contest the only open file.',ok:'If Black trades, your other rook recaptures and keeps the file.'},
 {f:'r5k1/1p3ppp/p3p3/8/8/4P3/PP3PPP/2R3K1 w - - 0 1',g:'move',a:['Rc7'],t:'A rook on the seventh row attacks pawns from the side and shuts in the king. Go there.',ok:'Black must now defend passively.'}]],
['Outposts',[{f:'r2q1rk1/pp2bppp/2np4/4p3/4P3/2N1B3/PPPQ1PPP/3R1RK1 w - - 0 1',g:'move',a:['Nd5'],t:'An outpost is a square that enemy pawns can no longer attack. A knight there is often worth nearly a rook. Occupy the outpost.',ok:'No black pawn can ever chase this knight away.'}]],
['Attacking the castled king',[
 {f:'r1bq1rk1/pppn1ppp/4p3/3pP3/1b1P4/2NB1N2/PPP2PPP/R1BQK2R w KQ - 0 8',g:'move',a:['Bxh7+'],t:'The Greek gift. It works when your pawn on e5 keeps a knight off f6, and your knight and queen can join quickly. Start the attack.',ok:'The idea is Kxh7, Ng5+ and then the queen comes to h5.'},
 {f:'5r1k/6pp/7N/8/2Q5/8/8/6K1 w - - 0 1',g:'move',a:['Qg8+'],t:'Smothered mate: a king hemmed in by its own pieces can fall to a lone knight. Find the sacrifice that sets it up.',ok:'The rook must take, and then Nf7 is mate.'}]],
['Rook endings: the bridge',[
 {f:'1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1',g:'move',a:['Rd1+'],t:'This is the Lucena position, the most important win in rook endings. Your king stands in front of its own pawn. First drive the black king a file further away.'},
 {f:'1K6/1P2k3/8/8/8/8/r7/3R4 w - - 0 1',g:'move',a:['Rd4'],t:'If your king steps out now, the black rook checks forever. Prepare a shield on the fourth row.',ok:'Now Kc7 and so on: when the checks come, the rook steps in on the fourth row. That is the bridge.'}]],
['Rook endings: the third row defence',[{f:'1R6/8/8/8/3kp3/8/r7/4K3 w - - 0 1',g:'move',a:['Rb3'],t:'Now you are the defender, a pawn down. This is the Philidor position. Keep your rook on the third row so the black king cannot advance.',ok:'Wait there. Once the pawn steps to e3, go to the far end and check from behind. Try it for real under Practice, Endgames.'}]],
// ----- stage 4: advanced
['Opening lines by sacrifice',[
 {f:'3rkb1r/p2nqppp/5n2/1B2p1B1/4P3/1Q6/PPP2PPP/2KR3R w k - 3 13',g:'move',a:['Rxd7'],t:'From a famous game won by Paul Morphy in Paris in 1858. Black is tied up and undeveloped. Every white piece is active, so material matters less than time. Keep the pressure on d7.',ok:'After Rxd7 the other rook arrives on d1 at once.'},
 {f:'4kb1r/p2n1ppp/4q3/4p1B1/4P3/1Q6/PPP2PPP/2KR4 w k - 0 16',g:'move',a:['Qb8+'],t:'A few moves later. Look at every check, however absurd, and calculate to the end.',ok:'Nxb8 and Rd8 is mate.'}]],
['Pawn breakthrough',[{f:'7k/ppp5/8/PPP5/8/8/8/7K w - - 0 1',g:'move',a:['b6'],t:'The kings are far away and the pawns are locked three against three. It looks equal, but White wins by force. Calculate both captures.',ok:'If axb6 then c6, and if cxb6 then a6. One pawn always gets through.'}]],
['Two aims at once',[{f:'7K/8/k1P5/7p/8/8/8/8 w - - 0 1',g:'move',a:['Kg7'],t:'A study by Richard Réti from 1921. Your king seems too slow to catch the pawn and too far to help its own. Find the route that does both. The result is a draw.',ok:'Walking the diagonal approaches both pawns at the same time, and Black cannot deal with both.'}]]];
const OPEN=[
['Italian Game','w','e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O',['Take the centre and open lines for the queen and bishop.','Develop and attack the e5 pawn.','Aim the bishop at f7, the weakest point near the black king.','Prepare to push d4 later.','Protect e4 and keep things solid.','King safe. Next come Re1 and a slow build-up.']],
['Ruy Lopez','w','e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O',['Take the centre.','Attack the e5 pawn.','Put pressure on the knight that defends e5.','Keep the bishop and the pressure.','Castle first. The e4 pawn can be won back.','Now e4 is properly protected.','Step back to a strong diagonal.','Prepare d4 and give the bishop a retreat square.']],
["Queen's Gambit",'w','d4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 h6 Bh4 b6',['Take the centre with the queen pawn, which is already protected.','Offer a side pawn to pull Black away from the centre.','Add pressure on d5.','Pin the knight that defends d5.','Free the other bishop.','Develop the last knight.','Keep the pin.']],
['London System','w','d4 d5 Bf4 Nf6 e3 c5 c3 Nc6 Nd2 e6 Ngf3 Bd6 Bg3 O-O Bd3 b6',['Take the centre.','Bring the bishop out before e3 shuts it in.','Support d4.','Build a sturdy pawn triangle.','Develop towards the centre.','Bring out the other knight, ready for Ne5.','Let Black trade only if it opens your h-file.','Point this bishop at the black king.']],
['Sicilian Najdorf','b','e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be2 e5 Nb3 Be7 O-O O-O',['Fight for d4 from the side and unbalance the game.','Guard e5 and open the bishop.','Trade a side pawn for a centre pawn.','Attack e4.','Stop pieces landing on b5 and prepare b5 yourself.','Take space and chase the knight.','Develop and get ready to castle.','King safe. Later play aims at the c-file.']],
['French Defence','b','e4 e6 d4 d5 Nc3 Nf6 Bg5 Be7 e5 Nfd7 Bxe7 Qxe7 f4 O-O Nf3 c5',['Prepare to hit the centre with d5.','Challenge e4 straight away.','Attack e4 again.','Break the pin.','Retreat, ready to attack the pawn chain.','Recapture and develop.','Get the king safe first.','Strike at the base of the white centre.']],
['Caro-Kann','b','e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 h6 Nf3 Nd7',['Support d5 while keeping the c8 bishop free.','Challenge the centre.','Trade the centre pawn.','Develop the bishop outside the pawn chain, hitting the knight.','Step back to safety.','Make a hole for the bishop, as h5 was coming.','Stop Ne5 and prepare Ngf6.']],
["King's Indian",'b','d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6 d5 Ne7',['Develop flexibly and stop e4 for now.','Prepare the long-diagonal bishop.','Let White build a centre, then attack it.','Hold back e5.','King safe before the fight starts.','Hit the centre.','Pressure d4 so that White must commit.','Reroute the knight, ready for f5 and a kingside attack.']]];

// name, position, advice, goal (win unless stated), stage
const DRILLS=[
['The pawn game','4k3/pppppppp/8/8/8/8/PPPPPPPP/4K3 w - - 0 1','Only kings and pawns. The first side to turn a pawn into a queen wins. A gentle first game.','queen',0],
['Queen and king against king','4k3/8/8/8/8/8/8/3QK3 w - - 0 1','Use the queen to shrink the box, bring your king up, then give mate. Watch out for stalemate.','',0],
['Two rooks against king','8/8/8/4k3/8/8/8/R3K2R w - - 0 1','Cut the king off one row at a time, with the rooks taking turns.','',0],
['Rook and king against king','8/8/8/4k3/8/8/8/R3K3 w - - 0 1','Trap the king in a box with the rook and push it back using your own king.','',1],
['King and pawn: the easy win','4k3/8/4K3/4P3/8/8/8/8 w - - 0 1','Lead with the king, not the pawn. Your king in front of the pawn wins.','',1],
['King and pawn: the opposition','8/8/4k3/8/4K3/8/4P3/8 w - - 0 1','You need the opposition to get through. Spare pawn moves are precious.','',2],
['Two bishops against king','8/8/4k3/8/8/8/8/2B1KB2 w - - 0 1','Keep the bishops side by side to build a wall, and drive the king into a corner.','',2],
['Lucena: win with the bridge','1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1','Check the king away, put the rook on the fourth row, then walk out.','',3],
['Philidor: hold the draw','1R6/8/8/8/3kp3/8/r7/4K3 w - - 0 1','You are a pawn down. Survive 25 moves without losing.','hold',3],
['Queen against rook','3k4/3r4/8/8/8/8/8/3QK3 w - - 0 1','Bring your king close, then force the rook away from its king and win it with a fork. Hard, even for strong players.','',4],
['Bishop and knight against king','8/8/4k3/8/8/8/8/4KBN1 w - - 0 1','Mate is only possible in a corner of your bishop\'s colour. You have 50 moves.','',4]];
const KINDS=[['m1','Mate in 1'],['m2','Mate in 2'],['m3','Mate in 3'],['t1','Tactics: easy'],['t2','Tactics: medium'],['t3','Tactics: hard'],['mine','My mistakes'],['end','Endgames']];
// Opponents. n = randomness in hundredths of a pawn for the small engine; elo = Stockfish strength setting.
const LEVELS=[{t:'1. First games',d:1,n:900},{t:'2. Very easy',d:1,n:300},{t:'3. Easy',d:2,n:130},{t:'4. Moderate',d:3,n:45},{t:'5. Stockfish 1400',elo:1400},{t:'6. Stockfish 1600',elo:1600},{t:'7. Stockfish 1800',elo:1800},{t:'8. Stockfish 2000',elo:2000},{t:'9. Stockfish 2300',elo:2300},{t:'10. Stockfish full strength',elo:0}];
// Training plan. l lessons, p puzzles [kind, how many], d drill, o opening, g finish a game, w win at level
const PLAN=[
['Complete beginner','Start from zero: learn how the pieces move, then play tiny games.',[['l',0,'Learn the board'],['l',1,'The rook'],['l',2,'The bishop'],['l',3,'The queen'],['l',4,'The knight'],['l',5,'The king'],['l',6,'The pawn'],['d',0,'Play the pawn game'],['l',7,'Castling'],['l',8,'Getting out of check'],['l',9,'Checkmate and stalemate'],['p','m1',6,'Solve 6 mates in one'],['l',10,'What pieces are worth'],['d',2,'Mate with two rooks'],['g',0,'Finish your first full game']]],
['Beginner','You know the rules. Now stop losing pieces for free and start taking the ones you are offered.',[['l','How to start a game'],['l','Keeping your pieces safe'],['l','Forks, pins and skewers'],['p','t1',10,'Solve 10 easy tactics'],['p','m1',15,'Solve 15 mates in one'],['d',1,'Mate with the queen'],['d',3,'Mate with one rook'],['o',0,'Learn the Italian Game'],['w',1,'Beat level 2'],['w',2,'Beat level 3']]],
['Improver','You rarely hang pieces. Look two moves ahead and learn to finish won games.',[['l','Removing the defender'],['l','Trapping a piece'],['l','Back rank tactics'],['l','The in-between move'],['l','Trading when you are ahead'],['l','Pawn races and the opposition'],['p','m2',12,'Solve 12 mates in two'],['p','t2',10,'Solve 10 medium tactics'],['d',4,'Win king and pawn'],['d',5,'Win with the opposition'],['o',6,'Learn the Caro-Kann as Black'],['w',3,'Beat level 4']]],
['Club player','Tactics are familiar. Add plans, attacking patterns and rook endings.',[['l','Rooks and open files'],['l','Outposts'],['l','Attacking the castled king'],['l','Rook endings: the bridge'],['l','Rook endings: the third row defence'],['p','m3',10,'Solve 10 mates in three'],['p','t2',18,'Solve 18 medium tactics'],['d',7,'Win the Lucena position'],['d',8,'Hold the Philidor position'],['d',6,'Mate with two bishops'],['o',1,'Learn the Ruy Lopez'],['w',4,'Beat Stockfish 1400'],['w',5,'Beat Stockfish 1600']]],
['Advanced','Deep calculation, hard endings and strong opponents. Review every game you play.',[['l','Opening lines by sacrifice'],['l','Pawn breakthrough'],['l','Two aims at once'],['p','t3',20,'Solve 20 hard tactics'],['d',9,'Win queen against rook'],['d',10,'Mate with bishop and knight'],['o',4,'Learn the Sicilian Najdorf'],['o',7,"Learn the King's Indian"],['w',7,'Beat Stockfish 2000'],['w',8,'Beat Stockfish 2300']]]];
for(const s of PLAN)for(const x of s[2])if(x[0]=='l'&&typeof x[1]=='string'){x[2]=x[1];x[1]=LESSONS.findIndex(l=>l[0]==x[1])}
const WORDS=[['Check','An attack on the king. It must be answered at once.'],['Checkmate','Check with no way out. The game is over.'],['Stalemate','No legal move, but no check. A draw.'],['Hanging','A piece that can be taken for free.'],['Material','The total value of the pieces: pawn 1, knight 3, bishop 3, rook 5, queen 9.'],['Develop','Bring a piece from its starting square into play.'],['Fork','One piece attacking two things at once.'],['Pin','A piece that cannot move without exposing something better behind it.'],['File and rank','A file is a column (a to h). A rank is a row (1 to 8).'],['Exchange','Both sides capture pieces of similar value.'],['e4, Nf3, Bxc6','How moves are written: a letter for the piece (K, Q, R, B, N; none for a pawn), x for a capture, then the square. + is check and # is mate.']];
