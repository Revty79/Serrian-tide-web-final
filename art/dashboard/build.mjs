// Run explicitly with Node. The dashboard only loads the seven compiled WebP files.
import { mkdir } from "node:fs/promises";
import sharp from "sharp";
import { surface } from "./pixels.mjs";
import { backdrop } from "./scenery.mjs";
import { library } from "./library.mjs";
import { offices } from "./offices.mjs";
import { heavens, realms, worlds, official, commons, convergence, shop } from "./scenes.mjs";

await mkdir("public/dashboard", { recursive: true });
const scenes={heavens,realms,worlds,admin:official,commons,convergence,shop};
for(const [id,draw] of Object.entries(scenes)) await build(id,id,draw);
for(const [id,[background,draw]] of Object.entries({...offices,...library})) await build("office-"+id,background,draw);

async function build(id,background,draw){
  const layers=[];
  function layer(width,height,left,top){
    const input=surface(width,height);
    layers.push({input, raw:{ width,height,channels:4 },left,top});
  }
  layer(176,96,0,0);
  backdrop(background);
  for(let frame=0;frame<32;frame++){
    layer(96,88,frame%8*96,96+Math.floor(frame/8)*88);
    draw(frame%8,frame<8?-1:frame-8);
  }
  await sharp({create:{width:768,height:448,channels:4,background:"#00000000"}})
    .composite(layers).webp({lossless:true,effort:6}).toFile("public/dashboard/"+id+".webp");
}
