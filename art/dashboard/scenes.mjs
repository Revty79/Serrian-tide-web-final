import { dot, rect, line, poly, oval, glow, noise, sprite } from "./pixels.mjs";
import { ink, gold, shine, wood, dark, star, pine, lamp, crate, platform, peak } from "./scenery.mjs";

const wave=[0,1,2,1,0,-1,-2,-1];
function rise(t,from,to,hold,end,max){
  return Math.round(max*Math.max(0,Math.min(1,(t-from)/(to-from),(end-t)/(end-hold))));
}
function sparkles(t,color,x,y,w,h,count=8){
  for(let i=0;i<count;i++){
    const a=x+noise(i,3)*w,b=y+(noise(i,4)*h-t*h/8+h)%h;
    if((i+t)%7===0) star(a,b,color); else dot(a,b,color,.84);
  }
}
function table(x,y,w){
  rect(x+3,y+6,6,16,ink);
  rect(x+w-9,y+6,6,16,ink);
  for(const u of [x+4,x+w-8]){
    rect(u,y+10,3,10,wood);
    rect(u,y+16,4,1,gold);
  }
  rect(x,y,w,14,ink);
  rect(x+1,y+1,w-2,12,wood);
  rect(x+1,y+1,w-2,6,"b26937");
  rect(x+2,y+7,w-4,1,"db9251");
  rect(x+1,y+9,w-2,2,dark);
  for(let i=1;i<w;i+=8) rect(x+i,y+10,1,3,gold);
}
function bottle(x,y,c){
  rect(x-4,y-6,9,6,ink);
  rect(x-3,y-7,7,8,ink);
  rect(x-2,y-10,5,5,ink);
  rect(x-1,y-10,3,3,gold);
  rect(x-2,y-7,5,1,"ccffff");
  rect(x-3,y-5,7,4,c);
  rect(x-2,y-3,5,3,c);
  rect(x-2,y-5,1,3,"eeffff");
  dot(x+1,y-2,"ddffff");
}
function fire(x,y,t,h){
  glow(x,y-3,h*2+3,"ff6619",.75);
  for(let i=-2;i<=2;i++){
    const n=h+wave[(t+i*3+8)%8]*2-Math.abs(i)*4;
    const u=x+i*3;
    poly("f44918",u-4,y,u+wave[(t+i+8)%8],y-n,u+3,y);
    poly("ffad1c",u-3,y,u-1,y-n*.68,u+3,y);
    poly("fff598",u-2,y,u+1,y-n*.4,u+2,y);
  }
  sparkles(t,"ffc562",x-8,y-h-9,16,12,5);
}
function heavens(t,f){
  const lift=rise(f,1,6,17,22,12), bob=wave[t]>0?1:0;
  platform(48,62,40,13,"31284c","66578b","c692fb");
  glow(44,36,36,"9639ff",.85);
  // Celestial robe, hood and hand-stitched stole.
  poly(ink,17,61,25,39,23,28,36,10+bob,50,24,47,38,56,63);
  poly("39246f",19,61,28,34,44,34,53,62);
  poly("7351b5",22,59,31,33,29,60);
  poly("9874e0",35,33,43,35,48,60,34,61);
  for(const x of [29,41]) line(x,35,x+(x===29?-4:4),59,gold,2);
  const y=28+bob;
  poly("7653cb",24,y+6,26,y-6,37,y-18,49,y-4,47,y+7,35,y+12);
  poly("b594ff",25,y+1,26,y-6,37,y-18,33,y-7);
  poly(gold,25,y+5,29,y-3,38,y-9,47,y+1,47,y+6,36,y+12);
  poly("191230",26,y+5,30,y-2,38,y-7,46,y+1,46,y+6,37,y+11);
  rect(32,y+2,3,2,"84ffff"); rect(40,y+2,3,2,"84ffff");
  star(37,y+13,"58eaff",2);
  line(44,43,56,41-lift,ink,8);
  line(44,42,56,40-lift,"8255cd",6);
  rect(55,40-lift,3,7,gold);
  line(61,56-lift,61,24-lift,"744030",3);
  line(61,56-lift,61,24-lift,gold);
  rect(58,40-lift,6,5,"ffcb89");
  const orb=21-lift;
  poly("ffe395",54,orb,61,orb+4,69,orb,62,orb+10);
  poly("46cbee",57,orb,62,orb-7,66,orb,62,orb+6);
  glow(62,orb,17+wave[t],"23d9ff",.85);
  star(61,orb,"f1ffff",2);
  // Raised relief map.
  poly("9c592d",16,70,27,53,75,53,84,71,51,78);
  poly(shine,15,68,27,52,75,52,84,69,51,75);
  poly("639f63",23,65,33,54,65,54,78,66,51,73);
  line(41,54,54,64,"47bdce",3); line(54,64,49,71,"47bdce",3);
  peak(36,62,13); pine(28,66,12,0,2); pine(42,66,9,0,2);
  oval(65,62,9,3,"c09aff");
  if(f>=6&&f<20){
    glow(65,51,22,"55faff",.91);
    sprite("wisp",65,61,[0,1,2,3,4,5,0,1][t],.9);
    if(f<9||f>=17) star(65,50,"ffffff",5);
    line(62,orb+8,65,37,"b8ffff");
    sparkles(t,"dbeaff",54,34,22,26);
  }
  sparkles(t,"f4bfff",13,14,65,42);
}
function realms(t,f){
  platform(48,66,37,10,"472c2e","746235","c9984a");
  const lift=rise(f,2,9,14,21,12), swing=rise(f,5,11,14,20,15);
  pine(20,58,34,0,0);
  crate(12,59,13);
  bottle(18,59,"44cda2");
  glow(41,42,32,"ffb030",.46);
  const y=29+(t<4?1:0);
  poly("481831",34,y,43,y,38,62,20+wave[t],57);
  poly("bc3131",34,y,40,y+6,33,55,22+wave[t],57);
  line(22+wave[t],57,34,52,gold);
  oval(41,67,13,3,ink,.6);
  sprite("warden",41,67,t<4?0:5,1.23,1.45);
  line(33,y-2,43,y+1,"a32129",3);
  rect(42,y+1,3,2,shine);
  line(47,y,51,y+3,gold,2);
  if(lift>0){
    const hx=53+Math.round(lift*.45),hy=47-lift;
    line(49,39,hx,hy,"1c1a37",5);
    line(50,39,hx,hy,"50638d",3);
    rect(hx,hy,4,4,"d78a59");
    const sx=hx+21-swing,sy=hy-9-lift;
    line(hx,hy,sx,sy,ink,5);
    line(hx+1,hy,sx+1,sy,"73adca",3);
    line(hx+1,hy,sx+1,sy,"eeffff");
    line(hx,hy-6,hx+6,hy-1,gold,2);
    glow(sx,sy,12,"60faff",.58);
    star(sx+1,sy,shine,1+t%2);
  }else{
    line(51,43,58,59,"83502e",3); line(51,41,55,40,gold,2);
  }
  sprite("fox",68,71,t<4?6:11,.86,1.3);
  for(let i=0;i<5;i++) line(77+i,67,76+2*i,62-i%3,"91ad4c");
  sparkles(t,"fbe871",16,28,66,29,4);
}
function worlds(t,f){
  platform(48,58,42,16,"553448","518b46","b9df69",8);
  const growth=rise(f,0,6,18,23,8);
  peak(47,48,28+growth*.75,"395074","8690ae");
  peak(27,52,22,"31567c","89a0b6");
  peak(67,48,20,"31567c","89a0b6");
  for(let i=0;i<12;i++) {
    const x=15+i*6;
    pine(x,56+(i%2)*3,9+noise(i)*10,(t+i)%8===2?1:0,2);
  }
  for(let i=0;i<37;i++){
    const x=47+Math.sin(i/6)*6;
    const w=2+Math.floor(i/6);
    if(i>13)rect(x-w,39+i,w*2+1,1,"1b7fbe");
    if(i>13)rect(x-w,39+i,w+3,1,"4edbd6");
    if((i-t+8)%4===0&&i>13)rect(x-w+2,39+i,w-1,1,"bcfffc");
    if(i<=13&&growth>i*.55)rect(x-1,39+i,3,1,"97f7ff");
  }
  for(let i=0;i<14;i++){
    rect(37+i,73,1,9-i%3,i%2?"63c9fe":"3985cf");
    rect(37+i,73+(t+i*6)%8,1,2,"b8ffff");
  }
  for(const x of [16,24,33,77,71]) pine(x,66-(x%3),17+x%9,t===3?1:0,0);
  for(const x of [29,59,81]) pine(x,69,5+growth*1.8,t===2?-1:0,2);
  const build=rise(f,6,12,18,23,10);
  if(build){
    rect(59,61-build,13,build,"fff09b");
    rect(68,61-build,4,build,"ab5b36");
    poly("5c2324",55,63-build,64,52-build,76,63-build);
    poly("eb5a2b",56,61-build,64,52-build,74,61-build);
    if(build>6){
      rect(62,56,3,5,dark);
      rect(67,54,3,3,shine);
      glow(65,54,9,"fff37c");
      for(let i=0;i<4;i++) oval(69+Math.round(Math.sin(t+i)),39-i*3-t%3,1+i,1,"e8ffff",.76);
    }
  }
  for(let i=0;i<7;i++) dot(12+noise(i)*70,57+noise(i,2)*9,shine);
  for(const x of [24,63]) {
    const y=18+wave[t]+x%5;
    line(x,y,x+3,y+2,"d1edff");line(x+3,y+2,x+6,y-wave[t],"d1edff");
  }
}
function official(t,f) {
  platform(48,65,37,10,dark,"885344","d09053",5);
  glow(48,41,33,"ff7042",.55);
  const bob=t<4?0:1;
  rect(33,29,31,21,dark);
  rect(35,32,27,19,"a52939");
  rect(42,34,12,15,"4b2951");
  for(let i=0;i<3;i++) rect(46,39+i*4,2,2,gold);
  poly("fff3c6",34,31,47,35,59,31,48,42);
  oval(47,25+bob,13,12,ink);
  oval(47,24+bob,12,11,"a597ab");
  oval(47,26+bob,8,9,"d78655");
  oval(46,24+bob,7,8,"ffcc8b");
  for(let j=0;j<4;j++) for(const x of [36,56]){
    oval(x,20+j*4+bob,4,3,"c7bdbe");
    rect(x-2,18+j*4+bob,4,2,"fff0d4");
  }
  for(const x of [41,50]){
    line(x-1,23+bob,x+3,23+bob,"6a3d40");
    rect(x,25+bob,2,2,ink);
    rect(x-1,27+bob,5,1,"ffed97");
  }
  poly("fff0d4",39,34+bob,46,29+bob,54,34+bob);
  oval(47,17+bob,13,5,"9b2732");
  rect(35,18+bob,25,3,"602144");
  rect(35,20+bob,25,1,gold);
  poly("e6e2d1",55,18,60,7,68,5,62,14);
  star(55,18+bob,gold);
  table(16,50,65);
  for(let i=0;i<3;i++){
    rect(16+i,48-i*4,14,4,i%2?"296469":"982e3a");
    rect(18+i,49-i*4,9,1,shine);
  }
  const read=rise(f,1,5,7,11,13),shift=rise(f,14,18,19,23,14);
  const x=37+shift,y=49-read;
  rect(x-1,y-1,22,13,"b25e33");
  rect(x,y,20,11,"f7ce84");
  rect(x,y,17,10,"ffe6aa");
  for(let i=0;i<3;i++) rect(x+3,y+2+i*2,10-i,1,"ae7452");
  if(f<2||f>20){
    const pen=42+wave[t]*2;
    line(pen-11,33,pen,53,wood);
    poly("dfe8ff",pen-13,31,pen-6,34,pen-4,45,pen-10,41);
    rect(pen-5,44,5,5,"eea863");
  }else{
    const stamp=rise(f,7,10,10,13,10);
    rect(54,32+stamp,6,9,gold);
    rect(51,40+stamp,11,4,"762035");
    rect(57,35+stamp,6,5,"ffbb7c");
    if(f>=11) {
      oval(x+15,y+7,3,3,"bc2630");
      dot(x+14,y+6,"fff196");
    }
  }
  rect(71,38,5,16,"ffdb8a");
  rect(69,53,9,2,gold);
  oval(73,34+wave[t],2,4,"ff9329");glow(73,36,19,"ff9e24",.88);
  rect(72,34,2,4,"fffec8");
}
export { heavens, realms, worlds, official };
export function commons(t,f){
  platform(48,61,43,15,"40243b","75463b","c9853e");
  pine(30,50,36,0,1);
  pine(73,53,27,0,0);
  const turn=f>1&&f<21;
  const blink=t>3?5:0;
  sprite("warden",48,49,blink,.8,1.45);
  sprite("guard",22,65,(turn?12:0)+blink,.94,1.48);
  sprite("warden",73,67,(turn?6:0)+blink,.87,1.45);
  const cheers=rise(f,4,9,15,21,9);
  if(cheers){
    const y=46-cheers;
    line(23,49,32,y,gold,3);
    rect(32,y-5,6,8,"b96926");
    rect(33,y-4,2,6,"f9b634");
    rect(31,y-6,7,3,"fff8d9");
    rect(37,y-3,2,4,"d39646");
  }
  line(36,64,53,70,dark,4); line(38,69,56,63,"ab6040",3);
  fire(48,64,t,16);
  glow(47,56,33,"ff8d14",.52);
  for(const x of [31,61]){
    if(f>(x===31?2:6)&&f<(x===31?16:20)){
      const y=x===31?19:23;
      rect(x-9,y-6,19,11,ink);
      rect(x-8,y-5,17,9,"ffedce");
      poly("ffedce",x-3,y+3,x+3,y+3,x-3,y+8);
      for(let i=0;i<3;i++) rect(x-5+i*4,y-1-(t%3===i?1:0),2,2,dark);
    }
  }
}
export function convergence(t,f){
  platform(48,64,43,13,"2b223b","57435a","cc7664",6);
  for(let i=0;i<13;i++)rect(12+noise(i)*68,61+noise(i,2)*10,5,1,"ac7f79");
  for(const x of [14,79]){
    rect(x-4,41,8,16,"51354a");
    rect(x-5,40,10,3,gold);
    fire(x,40,t,11);
  }
  glow(64,27,25,"f23f27",.62);
  const advance=rise(f,1,7,15,22,16), recoil=rise(f,10,12,13,17,8);
  const flap=[6,7,8,9,10,11,10,7][t];
  oval(62,54,15,4,ink,.74);
  sprite("bat",63+recoil,43+wave[t],flap,1.13,1.55);
  const x=33+advance;
  oval(x,66,10,3,ink,.6);
  sprite("guard",x,66,12+((advance===0||advance===16)?(t<4?0:5):[0,1,2,0,3,4][f%6]),.86,1.5);
  sprite("warden",19,72,12+(t<4?5:0),.74,1.36);
  line(22,61,30,50,"76cbf6",2);
  const cast=rise(f,6,10,11,15,10);
  line(x+5,55,x+14,41-cast,"7f9bf4",3);line(x+5,55,x+14,41-cast,"eeffff");
  line(x+4,49,x+10,54,gold,2);
  if(cast){
    glow(x+14,41-cast,15,"45bcff",.95);
    star(x+14,41-cast,"c7ffff",3);
    if(f>=10&&f<14)for(let j=0;j<9;j++){
      const a=j*.7,r=4+(f-10)*3;
      line(62+Math.cos(a)*r,31+Math.sin(a)*r,62+Math.cos(a)*(r+5),31+Math.sin(a)*(r+5),shine);
    }
  }
}
export function shop(t,f){
  platform(48,65,39,11,"542638","95633e","ffc360",5);
  rect(18,19,60,40,"482432");
  for(const x of [17,74]){
    rect(x,21,5,50,wood);rect(x,23,1,49,"da8544");
  }
  const y=t<4?40:41;
  oval(46,y+9,14,12,"227277");
  oval(46,y,10,11,ink);
  oval(46,y,9,10,"b45738");
  oval(45,y-2,8,7,"e68e50");
  oval(46,y+5,8,5,"552733");
  rect(44,y+4,5,2,"ffde98");
  oval(46,y-8,11,6,"29ac96");
  rect(39,y-2,14,3,"ffb261");
  for(const x of [41,49]) {
    rect(x,y-2,2,3,ink);
    dot(x,y-2,"ffefdb");
  }
  rect(44,y,3,2,"c56b40");
  line(39,y+3,43,y+1,"874331");
  line(47,y+1,52,y+3,"874331");
  line(37,y-7,46,y-4,"136f67");
  line(45,y-5,55,y-8,"136f67");
  rect(41,y-13,6,1,"6bd7ae");
  line(37,y-9,42,y-5,"a6e9a8",2);
  line(43,y-5,54,y-9,gold,2);
  star(46,y-6,shine);
  for(let i=0;i<9;i++){
    const x=12+i*8, c=i%2?"ffdf91":"e04332";
    poly(c,x,21,x+1+(4-i)*1.8,9,x+8+(4-i)*1.8,9,x+8,21);
    rect(x,21,8,5,i%2?"d79d59":"a62436");
    rect(x+1,26,6,2,i%2?"bb8146":"73223a");
    rect(x,19,8,2,i%2?"fff9c0":"ff7c38");
  }
  rect(19,8,58,2,gold);
  for(const x of [20,75]) {
    line(x,25,x,33,wood);lamp(x,36,t);
  }
  table(17,54,62);
  rect(33,60,27,10,"176172");
  rect(33,68,27,2,gold);
  star(46,64,shine,2);
  bottle(24,57,"a55ad7");
  bottle(33,56,"f43c42");
  const lift=rise(f,1,7,17,22,16);
  line(54,49,61,55-lift,"28a794",4);
  rect(60,54-lift,6,4,"ffd68b");
  bottle(64,54-lift,"24dbe1");
  glow(64,49-lift,lift+4,"1fffff",.65);
  if(lift>8)star(60,46-lift+wave[t],shine,2);
  for(let i=0;i<3;i++)rect(48,56-i*2,7,1,gold);
  if(f>=8&&f<17){
    const h=rise(f,8,12,12,17,13);
    oval(51,51-h,f%2?1:3,3,gold);
    star(51,50-h,shine);
  }
}
