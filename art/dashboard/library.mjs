import {rect,oval,line,poly,glow,sprite} from "./pixels.mjs";
import {platform,star,lamp,ink,dark,gold,shine,wood,crate,pine} from "./scenery.mjs";

const pulse=[0,1,2,1,0,-1,-2,-1],ice="b2fff8",steel="8191b8",ruby="d33745";
const flare=f=>Math.max(0,Math.min(8,f,23-f));
function ring(t,f){
  const n=flare(f);
  platform(48,67,41,11,dark,gold,"665184",5);
  oval(48,65,29,8,shine); oval(48,65,27,7,dark);
  glow(48,54,24+n,"a668ff",.55+n/20);
  for(let i=0;i<4;i++)star(29+i*13,59-(i*7+t*2)%16-n,ice,1);
  return n;
}
function races(t,f){
  const n=ring(t,f);
  const morph=n>5;
  sprite(morph?"fox":"warden",48,68,morph?(t<4?6:11):(t<4?0:5),1.28,1.7);
  if(n>2&&n<8)glow(48,48,26,shine,.95);
  lamp(14,51+pulse[t],t);lamp(82,51-pulse[t],t);
}
function skills(t,f){
  const n=flare(f);
  platform(48,68,45,11,dark,wood,"bf895b",4);
  rect(65,37,5,32,wood);rect(67,37,1,32,gold);
  for(let r=16;r>0;r-=4)oval(67,41,r,r,[ruby,shine,ruby,wood][r/4-1]);
  sprite("guard",22,68,12+(t<4?0:5),1.03,1.65);
  const x=28+n*5,y=50-n;
  line(x-21,y,x,y,ice);line(x-21,y-2,x-16,y,gold);star(x,y,shine,n===8?5:2);
  if(n===8)glow(67,42,19,gold,.9);
}
function derived(t,f){
  const n=ring(t,f);
  for(let j=0;j<3;j++)platform(48,64-j*5,22-j*4,4,ink,steel,"d9d6db",5);
  const y=27+pulse[t]-n;
  poly([[48,y-12],[62,y+4],[48,y+21],[34,y+4]],ink);
  poly([[48,y-10],[60,y+4],[48,y+19],[36,y+4]],"4bb6cf");
  poly([[48,y-10],[48,y+5],[36,y+4]],ice);
  poly([[48,y+19],[48,y+5],[60,y+4]],"7357e0");
  glow(48,y+3,n*2+5,ice,.6);star(48,y+4,shine,n+1);
}
function equipment(t,f){
  const n=flare(f);
  platform(48,68,42,12,dark,wood,"874539",5);
  rect(40,52,28,15,ink);rect(37,62,34,6,steel);
  poly([[25,43],[80,43],[72,54],[39,54]],steel);
  rect(28,43,50,3,ice);rect(25,38,54,4,"e94d1b");rect(38,38,42,2,shine);
  rect(33,34,3,12,gold);sprite("guard",17,68,12+(t<4?0:5),.86,1.48);
  line(24,39,50,15+2*n,wood);rect(43,10+n*2,15,11,ink);rect(44,11+n*2,13,6,steel);
  glow(51,40,14+n,"ff7435",.6);
  if(n>6)for(let j=0;j<6;j++)star(40+j*6,37-(t+j*4)%13,shine,2);
}
function inventory(t,f){
  const n=flare(f);
  rect(16,23,64,48,dark);
  for(let j=0;j<2;j++){
    const y=43+22*j;
    rect(12,y,72,5,wood);rect(12,y,72,1,gold);
    for(let i=0;i<4;i++){
      const x=25+i*15,b=y-(i===2&&j===0?n:0),c=[ruby,"38bbaf","894fc5","d0892e"][i];
      rect(x-2,b-15,5,10,c);rect(x-3,b-15,7,3,gold);
      oval(x,b-6,5,5,c);rect(x-2,b-9,1,4,shine);
      if(i===2&&j===0){glow(x,b-6,n+5,"ed7eff",.68);star(x+3,b-9+pulse[t],shine,2);}
    }
  }
  crate(18,76,17);crate(78,75,13);
}
function creatures(t,f){
  const n=flare(f);
  pine(12,68,42);pine(79,61,49);pine(90,70,32);
  oval(46,70,34,8,"24463a");oval(46,69,28,6,"698143");
  sprite("fox",39+n,70,(t<4?6:11),1.32,1.55);
  sprite("bat",58-n*2,24+pulse[t]+n,[0,1,2,3,2,1,0,1][t],.84,1.3);
  star(21,57+pulse[t],shine,1);
}
function campaigns(t,f){
  const n=flare(f);
  platform(48,62,40,13,dark,wood,gold);
  rect(19,34,58,31,"f6cd8e");
  for(let i=0;i<5;i++)pine(25+i*5,53-i%2*5,9);
  line(25,58,55,44,wood);line(55,44,70,54,wood);
  rect(52,25-n,2,30+n,wood);
  poly([[54,26-n],[68,32-n],[54,36-n]],ruby);
  star(53,24-n,shine,2);lamp(76,42,t);
}
export const library={races:["heavens",races],skills:["realms",skills],"derived-abilities":["heavens",derived],equipment:["convergence",equipment],inventory:["shop",inventory],creatures:["worlds",creatures],campaigns:["admin",campaigns]};
