import {dot,rect,oval,line,poly,glow,sprite,noise} from "./pixels.mjs";
import {platform,star,lamp,ink,dark,gold,shine,wood,crate} from "./scenery.mjs";

const light="ffd27e", ivory="fff0cf", aqua="67ffde";
const wave=[0,1,2,1,0,-1,-2,-1];
function rise(t,start,end,max) {
  return Math.round(max*Math.max(0,Math.min(1,(t-start)/5,(end-t)/5)));
}
function base(t,color="b86843"){
  platform(48,68,45,12,dark,wood,color,5);
  for(let i=0;i<14;i++){
    const x=7+noise(i)*82,y=66-((i*7+2*t)%48);
    dot(x,y,light,.65);
  }
}
function scroll(x,y,w,h){
  rect(x-1,y-1,w+2,h+2,dark);
  rect(x,y,w,h,"e7aa64");
  rect(x+2,y,w-4,h,"f9d792");
  for(const b of [y,y+h-2]){
    rect(x-2,b-1,w+4,4,wood);rect(x-1,b,w+2,2,light);rect(x,b,w,1,ivory);
  }
}
function users(t,f){
  base(t);
  const spread=rise(f,0,23,6);
  sprite("guard",23-spread,65,12+(t<4?0:5),.93,1.6);
  sprite("warden",73+spread,66,6+(t<4?5:0),.96,1.6);
  const y=24+wave[t]-spread;
  glow(48,y+18,28,"a194ff",.7);
  scroll(34,y,28,41);
  oval(48,y+13,5,6,dark);oval(48,y+21,9,4,dark);
  oval(47,y+13,4,5,"774659");
  for(let i=0;i<3;i++)rect(39,y+28+i*3,17-i*2,1,wood);
  if(spread>1){
    oval(58,y+34,6,6,"b52245");star(58,y+34,shine,3);
    star(31,y+t+3,ivory,2);
  }
}
function roles(t,f){
  base(t,"7451a6");
  const h=rise(f,1,23,12);
  for(const x of [18,76]){
    rect(x,38,3,30,dark);rect(x,43,1,22,gold);lamp(x+1,34,t);
  }
  poly(ink,25,25,48,18,71,25,68,56,48,73,28,56);
  poly(gold,27,26,48,20,69,26,66,55,48,70,30,55);
  poly("342269",30,28,48,23,66,28,63,53,48,66,33,53);
  poly("6841a1",31,29,48,24,48,64,34,52);
  line(27,26,48,20,ivory);
  for(const x of [34,62])for(let j=0;j<4;j++)dot(x,32+j*6,light);
  const y=37+wave[t]-h;
  glow(48,y,25+h,"ffee72",.55);
  oval(48,y,8,8,wood);oval(48,y,7,7,shine);oval(48,y,4,4,"623966");
  rect(46,y+6,5,15,gold);rect(46,y+6,2,15,ivory);
  rect(50,y+18,5,3,light);rect(50,y+13,4,3,light);
  if(h>5){star(53,y-5,ivory,3);star(39,y+9,aqua,2);}
}
function memberships(t,f){
  base(t);
  const colors=["51d5fe","d6a5ff","ff9c42","71fed8"];
  for(let i=0;i<4;i++){
    const x=14+22*i,y=48-(i%2)*13+wave[(i+t)%8]-rise(f,i*2,23,12);
    rect(x-5,y,11,68-y,ink);rect(x-4,y,9,66-y,"504373");rect(x-3,y,2,67-y,"937ab6");
    oval(x,68,8,3,dark);oval(x,66,8,2,gold);
    const c=colors[i];
    glow(x,y,18,c,.6);
    poly(gold,x-10,y-3,x,y-14,x+10,y-3,x,y+10);
    poly("3a214d",x-8,y-3,x,y-12,x+8,y-3,x,y+8);
    poly(c,x-6,y-3,x,y-10,x+6,y-3,x,y+5);
    line(x-5,y-3,x,y-9,ivory);
    poly(ivory,x-2,y-3,x,y-6,x+2,y-3,x,y);
    if(f>0&&f%4===i)star(x+6,y-8,ivory,2);
  }
}
function allowances(t,f){
  base(t);crate(8,67,14);crate(70,68,15);
  rect(45,25,6,42,wood);rect(46,24,2,44,shine);
  oval(48,67,14,4,dark);oval(48,65,13,3,light);
  const offset=wave[t]+rise(f,4,22,6);
  line(21,27-offset,75,27+offset,wood,4);line(21,26-offset,75,26+offset,gold,2);
  star(48,25,shine,4);
  for(const side of [-1,1]){
    const x=48+side*27,y=53+offset*side;
    for(const dx of [-14,14])line(x,y-26,x+dx,y,light);
    const height=side===1?rise(f,0,20,9):4;
    for(let j=0;j<height+2;j+=2){oval(x,y-2-j,7,2,"b45e27");oval(x,y-3-j,7,1,shine);}
    poly("af632a",x-15,y,x+15,y,x+8,y+6,x-8,y+6);
    rect(x-15,y,31,2,light);
    star(x+3,y-height-6,ivory);
  }
}
function activity(t,f){
  base(t);lamp(12,50,t);lamp(85,51,t);
  for(const x of [19,48]){
    rect(x-2,32,33,38,dark);rect(x,31,29,36,light);
    rect(x+1,30,27,34,"ffdfa0");line(x+1,30,x+25,30,ivory);
    for(let j=0;j<7;j++)rect(x+4,36+j*4,x===48&&j>3?Math.min(18,Math.max(0,f-1)):13+(j*3)%8,1,wood);
  }
  rect(45,31,3,34,"cf944f");rect(30,58,4,14,"ac2841");
  const x=51+rise(f,0,22,17),y=52+wave[t];
  line(x,y,x+21,y-36,wood,2);
  poly("8a61c7",x+3,y-9,x+8,y-30,x+22,y-40,x+20,y-17);
  poly("d0cffb",x+3,y-9,x+8,y-30,x+22,y-40);
  line(x,y,x+22,y-40,ivory);
  star(x,y,aqua,1);glow(x,y,14,"a276ff",.6);
}
function overview(t,f){
  base(t,"655688");
  for(const x of [22,74]){rect(x-3,54,7,14,dark);lamp(x,51,t);}
  const y=39+wave[t]-rise(f,0,23,7);
  oval(48,66,20,5,dark);oval(48,64,18,4,gold);oval(48,63,13,3,"42224c");
  glow(48,y,40,"8edaff",.75);
  oval(48,y,23,23,shine);oval(48,y,22,22,"251b4f");oval(48,y,19,19,"26608d");
  oval(47,y-3,17,16,"3195bd");
  for(let j=0;j<13;j++){
    const dx=((j*9+t+(f<0?0:f))%29)-14;
    const dy=Math.round(noise(j)*19)-11;
    oval(48+dx,y+dy,2+j%3,1+j%3,"60d2ab");
  }
  line(32,y-9,39,y-16,ivory,2);
  for(let x=-30;x<=30;x++){
    const dy=Math.round(8*Math.sqrt(1-x*x/900));
    dot(48+x,y+dy+x*.3,shine);if(Math.abs(x)>21)dot(48+x,y-dy+x*.3,gold);
  }
  const a=(f<0?t/8:f/24)*Math.PI*2;
  star(48+Math.cos(a)*30,y+Math.sin(a)*8+9*Math.cos(a),ivory,2);
}
function migration(t,f){
  base(t,"875139");
  for(const x of [7,68]){
    rect(x-2,17,25,48,ink);rect(x,18,21,46,wood);
    for(let y=20;y<=50;y+=15){
      rect(x+1,y,19,12,dark);
      for(let i=0;i<5;i++){
        const h=7+(i+y)%5,u=x+2+3*i;
        rect(u,y+12-h,3,h,["ac4860","5d65af","47988e","ad6a37","8866ab"][i]);
        rect(u,y+14-h,2,1,light);
      }
      rect(x-1,y+12,23,1,gold);
    }
    lamp(x+10,14,t);
  }
  sprite("warden",47,70,6+(t<4?0:5),1.1,1.6);
  const x=f<0?28:26+Math.min(40,f*3);
  const y=f<0?45+wave[t]:45-Math.round(18*Math.sin(Math.min(f,14)*Math.PI/14));
  glow(x,y,15,light,.55);scroll(x-6,y-7,12,14);
  for(let i=-3;i<=2;i+=3)rect(x-4,y+i,8,1,wood);
  if(f>=12){glow(x,y+4,15,aqua,.7);oval(x,y+4,4,4,"bd2647");star(x,y+4,ivory,2);star(x+7,y-6+wave[t],shine,2);}
}
function community(t,f){
  base(t,"874c3b");
  for(const x of [26,67])rect(x,26,5,42,wood);
  rect(19,19,58,34,ink);rect(21,21,54,30,gold);rect(22,22,52,28,wood);
  for(const x of [29,47,63]){
    scroll(x-4,26+(x%3)*2,12,16);
    for(const j of [33,36,39])rect(x-1,j,6,1,wood);
  }
  lamp(15,41,t);lamp(81,41,t);
  sprite("warden",45,72,6+(t<4?0:5),.95,1.6);
  const x=31+rise(f,0,23,31),y=28+wave[t]-rise(f,0,23,12);
  glow(x,y,18,shine,.65);
  rect(x-9,y-6,19,13,dark);rect(x-8,y-5,17,11,ivory);
  line(x-8,y-5,x,y+1,wood);line(x,y+1,x+8,y-5,wood);
  oval(x,y+1,2,2,"b12a50");star(x+8,y-6,shine);
}
export const offices={users:["commons",users],roles:["heavens",roles],memberships:["realms",memberships],
  allowances:["shop",allowances],activity:["admin",activity],overview:["worlds",overview],migration:["admin",migration],community:["commons",community]};
