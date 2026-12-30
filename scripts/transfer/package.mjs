import {Buffer} from "node:buffer";
import {CompactEncrypt,compactDecrypt,generateKeyPair,exportPKCS8,exportSPKI,importPKCS8,importSPKI} from "jose";
import {readFile,writeFile,mkdir,realpath,stat} from "node:fs/promises";
import {join,relative,isAbsolute,sep} from "node:path";
import process from "node:process";
import {createHash} from "node:crypto";
import {assertSource} from "./extract.mjs";

const alg="RSA-OAEP-256",enc="A256GCM";
const digest=bytes=>createHash("sha256").update(bytes).digest("hex");
async function privateDir(path){
  if(!isAbsolute(path))throw Error("Use an absolute private directory");
  const dir=await realpath(path),root=await realpath(process.cwd()),delta=relative(root,dir);
  if(!isAbsolute(delta)&&!delta.startsWith(".."+sep))throw Error("Outside checkout only");
  const info=await stat(dir);
  if(!info.isDirectory()||(process.platform!=="win32"&&((info.mode&0o077)||info.uid!==process.getuid())))throw Error("Require private directory");
  return dir;
}
const write=(path,content)=>writeFile(path,content,{flag:"wx",mode:0o600});
export async function keys(path){
  const dir=await privateDir(path);
  const pair=await generateKeyPair(alg,{modulusLength:3072,extractable:true});
  const pub=await exportSPKI(pair.publicKey);
  await write(join(dir,"receiver.key"),await exportPKCS8(pair.privateKey));
  await write(join(dir,"receiver.pub"),pub);
  return digest(pub);
}
async function seal(key,value){
  const bytes=Buffer.from(JSON.stringify(value));
  if(bytes.length>128*1024*1024)throw Error("Review bundle capacity");
  return new CompactEncrypt(bytes).setProtectedHeader({alg,enc}).encrypt(key);
}
async function open(key,value){
  const {plaintext}=await compactDecrypt(value,key,{keyManagementAlgorithms:[alg],contentEncryptionAlgorithms:[enc]});
  return JSON.parse(Buffer.from(plaintext).toString("utf8"));
}
export async function savePackage(path,data,fingerprint){
  assertSource(data);
  const dir=await privateDir(path),pem=await readFile(join(dir,"receiver.pub"),"utf8");
  if(!fingerprint||digest(pem)!==fingerprint)throw Error("Recipient mismatch");
  const key=await importSPKI(pem,alg);
  const {links,...accounts}=data;
  const counts={users:data.users.length,providers:data.accounts.length,roles:data.roles.length,preferences:data.preferences.length,references:links.length};
  const a=await seal(key,{accounts,counts,module:"account",requires:[]}),b=await seal(key,{batch:data.batch,links});
  await mkdir(join(dir,"export"),{mode:0o700});
  await write(join(dir,"export","accounts.jwe"),a);
  await write(join(dir,"export","references.jwe"),b);
  return digest(a+"\n"+b);
}
export async function receive(path,receipt){
  const dir=await privateDir(path);
  const a=await readFile(join(dir,"export","accounts.jwe"),"utf8");
  const b=await readFile(join(dir,"export","references.jwe"),"utf8");
  if(!receipt||digest(a+"\n"+b)!==receipt)throw Error("Check independent receipt");
  const key=await importPKCS8(await readFile(join(dir,"receiver.key"),"utf8"),alg);
  const envelope=await open(key,a),related=await open(key,b);
  const {accounts:data,counts}=envelope;
  if(envelope.module!=="account"||envelope.requires.length||counts.users!==data.users.length||
    counts.providers!==data.accounts.length||counts.roles!==data.roles.length||counts.preferences!==data.preferences.length||
    counts.references!==related.links.length)throw Error("Invalid record counts");
  if(data.batch!==related.batch)throw Error("Mixed exports");
  data.links=related.links;
  assertSource(data);
  return data;
}
export async function saveReview(path,receipt,review){
  const dir=await privateDir(path);
  const pub=await importSPKI(await readFile(join(dir,"receiver.pub"),"utf8"),alg);
  const privateKey=await importPKCS8(await readFile(join(dir,"receiver.key"),"utf8"),alg);
  const text=await seal(pub,review);
  if((await open(privateKey,text)).batch!==review.batch)throw Error("Review recipient mismatch");
  const name="review-"+receipt.slice(0,16)+"-"+Date.now()+".jwe";
  await write(join(dir,name),text);
  return name;
}
