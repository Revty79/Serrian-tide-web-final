import catalog from "./source.json" with {type:"json"};
export function sameSource(input){
  return input.source==="serrian-tide-website"&&input.format===1&&input.tag===catalog.tag&&input.commit===catalog.commit;
}
