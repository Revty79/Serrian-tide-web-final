"use client";
import Link from "next/link";
import Image from "next/image";
import {useState} from "react";
import type {AccountData} from "@/server/queries";
import {accountPages,date,sources,states,type AccountPage} from "./model";
import {HostingPanel,Products} from "./hosting";
import {Action,Allowances,Check,PlanCard,Shell,stepsFor,Tip} from "./workspace";

const help:Record<AccountPage,[string,string,string,string]> = {
  profile:["Choose the name, portrait and introduction you want to use.","Your identity","Your username stays fixed. A display name is a separate label.","Preview an image before saving. Only your account can see this private page."],
  settings:["Check your account record and verification state.","Account identity","Your username and email identify your account. They cannot be changed here.","Use Security for passwords and sessions, or Preferences for your dashboard."],
  membership:["Membership is separate from staff access and content ownership.","Current membership","A Player can host a Campaign as its G.O.D. The G.O.D. plan adds capacity. Creator eligibility requires rights to each work. Ascendant grants lifetime benefits without staff access.","Included slots follow your plan. Recurring add-ons keep their own end dates. Permanent grants and licensed Worlds remain separate."],
  security:["Review where you are signed in and manage your credentials.","Your sessions","Sessions are listed by sign-in and expiry time. Ending other sessions keeps this one.","Confirm your current password to end other sessions or change it. Recovery is available separately."],
  preferences:["These settings follow your account across browsers.","Motion and hints","Your device’s reduced motion preference takes priority. Help stays available even if tooltips are off.","Reset invitations to see them again. Take a Tour works even if invitations are disabled."],
};
function Password({name,label}:{name:string;label:string}){
  const [visible,set]=useState(false);
  return <div className="password"><label>{label}<input required name={name} type={visible?"text":"password"} minLength={8} maxLength={128}
    autoComplete={name==="current"?"current-password":"new-password"}/></label>
    <button type="button" aria-label={(visible?"Hide ":"Show ")+label} onClick={()=>set(!visible)}>{visible?"Hide":"Show"}</button></div>;
}
function Profile({data}:{data:AccountData}){
  const {member:m}=data;
  const [image,set]=useState<string|null>();
  const [error,fail]=useState("");
  const [reading,wait]=useState(false);
  const current=image===undefined?m.avatar:image;
  const plan=data.plans.find(p=>p.id===data.term.plan)!;
  async function pick(file:File){
    fail("");wait(true);
    try{
      if(!["image/png","image/jpeg","image/webp"].includes(file.type)||file.size>2097152)throw Error();
      const bitmap=await createImageBitmap(file);
      const big=bitmap.width*bitmap.height>16000000;bitmap.close();
      if(big)throw Error();
      const reader=new FileReader();
      const data=await new Promise<string>((resolve,reject)=>{
        reader.onload=()=>resolve(String(reader.result));reader.onerror=reject;reader.readAsDataURL(file);
      });
      set(data);
    }catch{fail("Choose a still PNG, JPEG or WebP up to 2 MB and 16 megapixels.");}
    finally{wait(false);}
  }
  return <div className="split">
    <section className="panel stack avatarBlock">
      <Image unoptimized width={144} height={144} src={current||"/alchemy.png"} alt="Profile preview" className="avatar"/>
      <h2 id="identity">{m.name}</h2><p>@{m.username}</p>
      {m.show_badge&&<span className="badge">{plan.badge}</span>}
      <small>Joined {date(m.created)}</small>
      <Link prefetch={false} href="/account/membership">{plan.name} benefits</Link>
    </section>
    <section className="panel stack">
      <h2 id="controls">Edit profile</h2>
      <p>Your display name and username identify you in <a href="/commons">The Commons</a>. Choose Privacy there to share your portrait, biography or enabled badge.</p>
      <Action personal action="profile" extra={{avatar:image}} label="Save profile" disabled={reading||!!error}
        cancel={()=>window.location.reload()} onSuccess={()=>set(undefined)}>
        <label>Display name<input required maxLength={128} name="name" defaultValue={m.name}/></label>
        <label>Short biography<textarea name="bio" maxLength={500} defaultValue={m.bio} placeholder="Introduce yourself in up to 500 characters."/></label>
        <label>Profile image<input type="file" accept="image/jpeg,image/png,image/webp" disabled={reading}
          onChange={e=>{const file=e.target.files?.[0];if(file)void pick(file);e.target.value="";}}/></label>
        <small>Still PNG, JPEG or WebP up to 2 MB and 16 megapixels. Your preview uses a square crop.</small>
        {error&&<p role="alert">{error}</p>}
        {(current||error)&&<div><button type="button" disabled={reading} onClick={()=>{set(null);fail("");}}>Remove image</button></div>}
        <Check name="showBadge" label="Show my membership badge on my profile" checked={m.show_badge}/>
      </Action>
    </section>
  </div>;
}
export function Account({area,data}:{area:AccountPage;data:AccountData}){
  const {member:m,term,plans,sessions}=data;
  const title=accountPages[area],plan=plans.find(p=>p.id===term.plan)!;
  const [intro,heading,explain,action]=help[area];
  const steps=stepsFor(title,intro,[["identity",heading,explain],["controls",area==="membership"?"Allowances":"Your options",action],
    ["storage","One storage pool","The account shares one storage allowance. Official assets are exempt."],
    ["hosting","Independent hosting","All plans can add monthly Campaign slots, personal World slots or storage."],
    ["licenses","Purchased Worlds","Dedicated slots stay with their licensed edition even after a downgrade."]]);
  return <Shell title={title} settings={m} username={m.username} admin={data.admin} account={area} steps={steps}>
    {area==="profile"&&<Profile data={data}/>}
    {area==="settings"&&<div className="grid">
      <section className="panel stack">
        <h2 id="identity">Account information</h2>
        <dl><dt>Username</dt><dd>{m.username}</dd><dt>Email</dt><dd>{m.email}</dd>
          <dt>Email verification</dt><dd>{m.verified?"Verified":"Unverified"}</dd>
          <dt>Status</dt><dd>{states[m.status]}</dd><dt>Created</dt><dd>{date(m.created)}</dd><dt>Last sign-in</dt><dd>{date(m.last_login)}</dd></dl>
        {data.isOwner&&<>
          <span className="badge">Website Owner</span>
          <Link prefetch={false} href="/admin/migration">Open Migration Center</Link>
        </>}
        <small>Username and email changes are unavailable until identity verification and recovery safeguards are in place.</small>
      </section>
      <section className="panel stack">
        <h2 id="controls">Account controls</h2><Link prefetch={false} href="/account/security">Password and active sessions</Link>
        <Link prefetch={false} href="/account/preferences">Motion, guidance and tours</Link><Link prefetch={false} href="/account/membership">Allowances and benefits</Link>
        {data.showRequest&&<details id="owner-setup" open={data.admin}><summary>Local Website Owner setup</summary>
          <p>Only the site operator should complete this one-time setup. Confirm that <strong>@{m.username}</strong> is the intended permanent Website Owner.</p>
          <ol>
            <li>Enter your current password below and choose Request local confirmation.</li>
            <li>Stay signed in. Within ten minutes, run <code>npm run owner:assign</code> in the local project terminal. Keep the request ID private.</li>
            <li>After confirmation, refresh this page to see your Website Owner badge and Migration Center link.</li>
          </ol>
          <Action personal action="owner.request" label="Request local confirmation"><Password name="current" label="Current password"/></Action>
        </details>}
      </section>
    </div>}
    {area==="membership"&&<div className="stack">
      <div className="split">
        <section className="panel stack"><h2 id="identity">{plan.name}</h2><span className="badge">{plan.badge}</span>
          <p>{plan.description}</p><strong>{sources[term.source]}</strong>
          {term.ends_at&&<p>{term.cancel_at_end?"Cancellation scheduled":"Expires"} · {date(term.ends_at)}</p>}
          <p>{plan.publishing?"Eligible to publish authorized work once publishing opens.":"Publishing eligibility is not included."}</p>
          <small>Membership never transfers ownership or grants staff authority.</small>
        </section>
        <section className="panel stack"><h2 id="controls">Your benefits</h2><Allowances limits={data.limits}/></section>
      </div>
      <div className="row"><h2>Compare memberships</h2><Tip label="Memberships">{explain}</Tip></div>
      <div className="grid">{plans.filter(p=>p.active||p.id===plan.id).map(p=><PlanCard key={p.id} plan={p} selected={p.id===plan.id}/>)}</div>
      {data.hosting&&<><Products products={data.hosting.products}/><HostingPanel info={data.hosting}/></>}
      <p className="muted">USD prices are for reference. Benefits describe future features. Subscriptions and purchases are unavailable. All memberships can join unlimited Campaigns as those features open.</p>
    </div>}
    {area==="security"&&<div className="grid">
      <section className="panel stack">
        <h2 id="identity">Active sessions</h2>
        {sessions.map((s,i)=><div className="tile" key={i}><strong>{s.current?"This session":"Other session"}</strong>
          <p>Signed in · {date(s.started)}</p><small>Expires · {date(s.expires)}</small></div>)}
        {sessions.length>1&&<Action action="security" personal label="End other sessions"><Password label="Current password" name="current"/></Action>}
      </section>
      <section className="panel stack">
        <h2 id="controls">Change password</h2>
        <p>Use 8–128 characters. Changing your password ends all other sessions and invalidates existing recovery links.</p>
        <Action action="password" personal label="Change password">
          <Password label="Current password" name="current"/><Password label="New password" name="next"/>
          <Password label="Repeat new password" name="confirmation"/>
        </Action>
        <a href="/login?tab=recover">Recover password</a>
      </section>
    </div>}
    {area==="preferences"&&<div className="grid">
      <section className="panel stack">
        <h2 id="identity">Motion and guidance</h2>
        <Action personal action="preferences" label="Save preferences" cancel={()=>window.location.reload()}>
          <Check name="animations" label="Play dashboard animations" checked={m.animations}/>
          <Check name="reduced" label="Reduce motion" checked={m.reduced}/>
          <small>Reduced motion here or on your device keeps the scenes still. Dashboard pause applies to the current visit.</small>
          <Check name="hints" label="Show tooltips on hover and focus" checked={m.hints}/>
          <Check name="invitations" label="Offer guided tours" checked={m.invitations}/>
          <Check name="reset" label="Reset tour invitations when I save" checked={false}/>
        </Action>
      </section>
      <section className="panel stack">
        <h2 id="controls">Replay a tour</h2><p>Choose Take a Tour on any section to replay it. Help and question marks stay available when tooltips are off.</p>
        <a href="/dashboard">Main dashboard</a>{data.admin&&<Link prefetch={false} href="/admin">Admin dashboard</Link>}
      </section>
    </div>}
  </Shell>;
}
