import type {PoolClient} from "pg";
import {type Connection,requireThat} from "./authority.ts";
import type {Hosting,HostingTerm,License,Product,Storage} from "../features/members/model.ts";

type Asset={account:string;physicalKey:string;category:string;bytes:bigint;official:boolean};
// Charge a shared physical asset once per responsible account. Callers resolve
// ownership, sharing and the canonical physical key on the server before counting.
export function measure(id:string,assets:Iterable<Asset>){
  const seen=new Map<string,bigint>();
  const categories=new Map<string,bigint>();
  let total=0n;
  for(const item of assets){
    if(item.official||item.account!==id)continue;
    requireThat(item.bytes>=0n&&item.physicalKey);
    if(seen.has(item.physicalKey)){
      requireThat(seen.get(item.physicalKey)===item.bytes,"Conflicting asset sizes.");
      continue;
    }
    seen.set(item.physicalKey,item.bytes);
    categories.set(item.category,(categories.get(item.category)??0n)+item.bytes);
    total+=item.bytes;
  }
  return {total,categories};
}

export async function storage(db:Connection,id:string):Promise<Storage>{
  const {rows:[row]}=await db.query(`SELECT p.storage_bytes AS included,
    (coalesce(octet_length(a.avatar),0)::bigint+coalesce((SELECT sum(octet_length(bytes)) FROM library_asset WHERE owner=$1 AND NOT official),0))::text AS used,
    coalesce((SELECT sum(effective) FROM active_hosting WHERE resource='storage' AND user_id=$1),0) AS recurring,
    coalesce(sum(g.quantity) FILTER(WHERE g.ends_at IS NULL),0) AS permanent,
    coalesce(sum(g.quantity) FILTER(WHERE g.ends_at IS NOT NULL),0) AS temporary
    FROM effective_membership m JOIN membership_plan p ON p.id=m.plan JOIN member_profile a ON a.user_id=m.user_id
    LEFT JOIN allowance_grant g ON g.user_id=m.user_id AND g.resource='storage' AND g.reversed_at IS NULL
    AND g.starts_at<=statement_timestamp() AND (g.ends_at IS NULL OR g.ends_at>statement_timestamp())
    WHERE m.user_id=$1 GROUP BY p.id,a.user_id`,[id]);
  requireThat(row);
  const total=row.included===null?null:BigInt(row.included)+BigInt(row.recurring)+BigInt(row.permanent)+BigInt(row.temporary);
  const over=total!==null&&BigInt(row.used)>total;
  return {...row,over,total:total===null?null:String(total),remaining:total===null?null:over?"0":String(total-BigInt(row.used))};
}
// Require the same transaction through the asset write. Production integrations
// must extend the inventory in storage() before enabling additional upload types.
export async function checkSpace(tx:PoolClient,id:string,delta:bigint){
  requireThat((await tx.query("SELECT FROM member_profile WHERE user_id=$1 AND status='active' FOR UPDATE",[id])).rowCount);
  const current=await storage(tx,id);
  requireThat(BigInt(current.used)+delta>=0n);
  requireThat(delta<=0n||current.total===null||BigInt(current.used)+delta<=BigInt(current.total),
    "This upload would exceed pooled storage. Free space or add hosting first.");
}

export async function products(db:Connection){
  return (await db.query<Product>("SELECT * FROM hosting_product ORDER BY resource")).rows;
}
export async function hosting(db:Connection,id:string,admin=false):Promise<Hosting>{
  const terms=(await db.query<HostingTerm>(`SELECT id,resource,quantity,source,starts_at,ends_at,cancel_at_end,closed_at,
    (closed_at IS NULL AND starts_at<=statement_timestamp() AND ends_at>statement_timestamp()) AS active
    ${admin?",reason":""} FROM hosting_term WHERE user_id=$1 ORDER BY starts_at DESC`,[id])).rows;
  const licenses=(await db.query<License>(`SELECT id,world_key,license_key,source,granted_at,reversed_at
    ${admin?",reason":""} FROM world_license WHERE user_id=$1 ORDER BY granted_at DESC`,[id])).rows;
  return {products:await products(db),terms,licenses,storage:await storage(db,id)};
}
export async function dedicatedHost(db:Connection,id:string,edition:string){
  return !!(await db.query("SELECT FROM world_license WHERE user_id=$1 AND world_key=$2 AND reversed_at IS NULL",[id,edition])).rowCount;
}
export type CommercialReview={
  currency:"USD";saleCents:bigint;processingCents:bigint;transactionCostsCents:bigint;taxCents:bigint;
  refundsCents:bigint;creatorProceedsCents:bigint;approvedPlatformCostsCents:bigint;
};
