"use client";
import {date,gb,units,usd,sources,type Hosting,type Product} from "./model";
import {Action,Check,Tip} from "./workspace";

export function Products({products,edit=false}:{products:Product[];edit?:boolean}){
  return <section className="panel stack">
    <div className="row"><h2 id="products">Additional monthly hosting</h2>
      <Tip label="Additional hosting">All memberships, including free Player, can hold multiple recurring add-ons. They have independent terms. Adding Campaign or World slots does not add storage.</Tip>
    </div>
    <p>USD per unit each month. Rates are for reference. Checkout and billing are unavailable.</p>
    <div className="grid">
      {products.map(p=><div key={p.resource} className="tile stack">
        <h3>{units[p.resource]}</h3>
        <strong>{p.resource==="storage"?gb(p.units):"1 slot"} · {usd(p.monthly_cents)} monthly</strong>
        {!p.active&&<small>Closed to new terms</small>}
        {edit&&<details><summary>Edit hosting rate</summary>
          <Action action="product.save" label="Preview rate" extra={{resource:p.resource}}>
            <label>Monthly rate (USD)<input name="price" inputMode="decimal" required defaultValue={usd(p.monthly_cents).slice(1)}/></label>
            {p.resource==="storage"&&<label>Package size (GB)<input name="size" inputMode="decimal" defaultValue={gb(p.units).split(" ")[0]} required/></label>}
            <Check name="active" label="Active for new terms" checked={p.active}/>
          </Action>
        </details>}
      </div>)}
    </div>
  </section>;
}

export function HostingPanel({info,target}:{info:Hosting;target?:string}){
  const {terms,licenses,storage:s,products}=info;
  const available=products.filter(p=>p.active);
  return <>
    <section className="panel stack">
      <div className="row"><h2 id="storage">Pooled storage</h2>
        <Tip label="Pooled storage">One shared allowance across your account. A GB is one billion bytes. Official assets are exempt. Only saved profile artwork is currently measured.</Tip></div>
      <div className="grid">
        <div className="tile"><span className="eyebrow">Total capacity</span><p className="amount">{gb(s.total)}</p>
          <p>{BigInt(s.used).toLocaleString("en-US")} bytes used by profile artwork</p>
          <small>Other resource types await integration.</small></div>
        <dl><dt>Included</dt><dd>{gb(s.included)}</dd><dt>Recurring</dt><dd>{gb(s.recurring)}</dd>
          <dt>Permanent grants</dt><dd>{gb(s.permanent)}</dd><dt>Temporary grants</dt><dd>{gb(s.temporary)}</dd></dl>
      </div>
      {s.over&&<p className="warning">Over the storage limit. Existing content is retained. Free space or add capacity before increasing usage.</p>}
    </section>
    <section className="panel stack">
      <div className="row"><h2 id="hosting">Recurring add-ons</h2>
        <Tip label="Hosting terms">Terms run independently of membership. When a term ends its extra capacity stops. Existing resources are preserved. Manual terms do not incur charges or automatically renew.</Tip></div>
      {!terms.length&&<p>No additional hosting terms.</p>}
      {terms.map(t=><div className="tile stack" key={t.id}>
        <strong>{t.quantity} × {units[t.resource]} · {sources[t.source]}</strong>
        <p>{t.closed_at?"Ended":!t.active?"Expired":t.cancel_at_end?"Cancellation scheduled":"Active until"} · {date(t.closed_at??t.ends_at)}</p>
        {t.reason&&<small>{t.reason}</small>}
        {target&&t.active&&t.source!=="subscription"&&<details>
          <summary>Manage this term</summary>
          {!t.cancel_at_end&&<Action action="hosting.cancel" label="Cancel at period end" extra={{target,term:t.id}}/>}
          <Action action="hosting.end" label="End term now" extra={{target,term:t.id}}/>
        </details>}
      </div>)}
      {target&&available.length>0&&<Action action="hosting.add" label="Preview hosting term" extra={{target}}>
        <h3>Grant a hosting period</h3>
        <small>For development or complimentary use. No charge or automatic renewal.</small>
        <div className="grid">
          <label>Hosting product<select name="resource">{available.map(p=><option key={p.resource} value={p.resource}>
            {units[p.resource]} · {p.resource==="storage"?gb(p.units):"1 slot"}</option>)}</select></label>
          <label>Units<input name="quantity" type="number" min={1} max={1000000} defaultValue={1} required/></label>
          <label>Term source<select name="source"><option value="development">Development grant</option><option value="complimentary">Complimentary</option></select></label>
          <label>Period ends · local<input name="until" type="datetime-local" required/></label>
        </div>
      </Action>}
    </section>
    <section className="panel stack">
      <div className="row"><h2 id="licenses">Marketplace World licenses</h2>
        <Tip label="Dedicated World hosting">Each licensed World has its own permanent hosting slot, usable only for that World. It never uses a personal World slot. A license does not grant redistribution rights.</Tip></div>
      <p>Permanent licensed access and dedicated hosting remain separate from recurring personal slots.</p>
      {!licenses.length&&<small>No purchased or manually granted World licenses.</small>}
      {licenses.map(l=><div className="tile stack" key={l.id}>
        <strong>{l.world_key} · {sources[l.source]}</strong>
        <p>License {l.license_key} · {date(l.granted_at)}</p>
        <small>{l.reversed_at?"Reversed "+date(l.reversed_at):"One permanent slot for this edition only."}</small>
        {target&&!l.reversed_at&&l.source!=="purchase"&&<details><summary>Reverse manual license</summary>
          <Action action="license.reverse" label="Review license reversal" extra={{target,licenseId:l.id}}/>
        </details>}
      </div>)}
      {target&&<details><summary>Grant a dedicated World license</summary>
        <Action action="license.add" extra={{target}} label="Preview license">
          <small>Use a stable edition reference and approved license reference. This creates an entitlement only. No World, purchase or payment is created.</small>
          <div className="grid">
            <label>World edition reference<input required name="world" maxLength={120}/></label>
            <label>License reference<input required name="license" maxLength={120}/></label>
            <label>License source<select name="source"><option value="development">Development grant</option><option value="complimentary">Complimentary</option></select></label>
          </div>
        </Action>
      </details>}
    </section>
  </>;
}
