import {isolated} from "./cluster.mjs";
import {migration} from "../scripts/migrations.mjs";
import {community} from "../src/server/community/service.ts";
import {defaults,scoped} from "../src/features/community/model.ts";
import {bootstrap} from "../src/server/authority.ts";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import console from "node:console";
import process from "node:process";

try{
  for(const kind of ["campaign","session"]){
    const room={scope:kind,parent_ref:"one"};
    const home={kind,parent:"one",participant:true,mayPost:false};
    assert.ok(scoped(room,"a",home));
    assert.ok(!scoped(room,"a",home,true));
    assert.ok(scoped(room,"a",{...home,mayPost:true},true));
    for(const change of [{kind:"commons"},{parent:"two"},{participant:false},{kind:kind==="session"?"campaign":"session"}])
      assert.ok(!scoped(room,"a",{...home,...change}));
  }
  console.log("PASS parent boundaries, membership and distinct write authorization");
  await isolated(async({pool,restart})=>{
    const tx=await pool.connect();
    try{await migration(tx,true);}finally{tx.release();}
    for(const name of ["owner","river","sun","moon"]){
      await pool.query(`INSERT INTO "user"(id,name,email,username,"displayUsername") VALUES ($1,$1,$1||'@example.invalid',$1,$1)`,[name]);
      await pool.query(`INSERT INTO session(id,"userId",token,"expiresAt","updatedAt") VALUES ($1,$1,$2,now()+interval '1 hour',now())`,[name,randomUUID()]);
    }
    await bootstrap(pool,"owner",(await pool.query("INSERT INTO owner_request(user_id,session_id) VALUES('owner','owner') RETURNING request_id")).rows[0].request_id);
    const act=(id,action,data={})=>community(pool,id,id,false,{action,...data});
    const view=(id,room,extra)=>act(id,"snapshot",{room,...extra});
    const seed=await view("river");
    assert.equal(seed.rooms.length,6);
    assert.equal(seed.room.title,"General");
    const room=seed.room.id;
    assert.ok(!JSON.stringify(seed).includes("@example.invalid"));
    const hidden=(await pool.query("INSERT INTO community_room(scope,title,parent_ref) VALUES('campaign','Fixture','one') RETURNING id")).rows[0].id;
    assert.equal((await view("owner",hidden)).room,undefined);
    const post={room,body:"Hello <b> @sun",request:randomUUID()};
    await assert.rejects(act("owner","send",{...post,room:hidden}));
    await assert.rejects(act("river","send",{...post,room:seed.rooms.at(-1).id}));
    const [{id},retry]=await Promise.all([act("river","send",post),act("river","send",post)]);
    assert.equal(id,retry.id);
    assert.equal((await view("sun")).unseen,1);
    await assert.rejects(act("river","send",{...post,body:"changed"}));
    await act("sun","send",{room,body:"Reply",reply:id,request:randomUUID()});
    assert.equal((await view("river")).notices[0].kind,"reply");
    await act("river","edit",{room,id,body:"Updated"});
    assert.equal((await view("sun")).messages[1].quote,"Updated");
    await assert.rejects(act("sun","remove",{room,id}));
    await act("river","remove",{room,id});
    assert.ok(!(await view("sun")).messages[1].quote);
    assert.equal((await pool.query("SELECT FROM community_revision")).rowCount,2);
    console.log("PASS simultaneous sends, replay, reply, mention, edit, removal, excerpt redaction");
    await assert.rejects(act("sun","direct",{username:"river"}));
    await Promise.all([act("sun","request",{username:"river"}),act("river","request",{username:"sun"})]);
    assert.equal((await view("sun")).friends[0].relation,"friend");
    const [a,b]=await Promise.all([act("sun","direct",{username:"river"}),act("river","direct",{username:"sun"})]);
    assert.equal(a.room,b.room);
    const dm={room:a.room,body:"Only one excerpt",request:randomUUID()};
    const sent=await act("sun","send",dm);
    await act("sun","send",{...dm,body:"Never reveal",request:randomUUID()});
    assert.equal((await view("owner",dm.room)).room,undefined);
    await assert.rejects(act("moon","send",{...dm,request:randomUUID()}));
    await assert.rejects(act("owner","moderate",{...sent,room:dm.room,reason:"Restricted"}));
    await act("river","report",{room:dm.room,...sent,reason:"Test report"});
    const staff=await act("owner","office");
    assert.equal(staff.reports[0].evidence,dm.body);
    assert.ok(!JSON.stringify(staff).includes("Never reveal"));
    await act("owner","resolve",{id:staff.reports[0].id,reason:"Test case",outcome:"Reviewed"});
    await act("river","preferences",{...defaults,availability:"Do Not Disturb",publish:true});
    const before=(await view("river")).unseen;
    await act("sun","send",{...dm,request:randomUUID()});
    assert.equal((await view("river")).unseen,before);
    await act("river","block",{username:"sun"});
    assert.equal((await view("sun",dm.room)).room,undefined);
    await assert.rejects(act("sun","request",{username:"river"}));
    await assert.rejects(act("sun","profile",{username:"river"}));
    await act("river","unblock",{username:"sun"});
    await assert.rejects(act("sun","send",{...dm,request:randomUUID()}));
    console.log("PASS crossed requests, private participants, single excerpt, privacy, blocks, notification policy");
    for(const action of ["cancel","decline"]){
      await act("sun","request",{username:"river"});
      await act(action==="decline"?"river":"sun",action,{username:action==="decline"?"sun":"river"});
      assert.equal((await view("sun")).friends.length,0);
    }
    await act("river","preferences",{...defaults,requests:false});
    await assert.rejects(act("moon","request",{username:"river"}));
    const reason="Test hold";
    await act("owner","restrict",{username:"moon",duration:"15",reason});
    await assert.rejects(act("moon","send",{...post,request:randomUUID()}));
    await pool.query("UPDATE community_restriction SET expires=now()-interval '1 second'");
    for(let i=0;i<5;i++)await act("moon","send",{...post,body:"Test",request:randomUUID()});
    await assert.rejects(act("moon","send",{...post,request:randomUUID()}),/wait/);
    await pool.query("UPDATE session SET \"expiresAt\"=now() WHERE id='moon'");
    await assert.rejects(view("moon"));
    pool=await restart();
    assert.equal((await view("river")).messages.length,7);
    console.log("PASS decline, cancel, timed restriction expiry, rate limit, expired sessions, restart");
  });
}catch(e){
  console.error(e.name,e.code,e.stack?.match(/[a-z]+\.(?:mjs|ts):\d+/g));process.exitCode=1;
}
