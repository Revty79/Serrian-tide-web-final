import {access,writeFile} from "node:fs/promises";

const gallery={
  "My Account":{
    profile:"My Profile",settings:"Account Settings",security:"Security",preferences:"Personal Preferences",
    benefits:"Membership & Benefits","creator-hosting":"Creator with 40 GB and a dedicated World"
  },
  "Staff tools":{
    "staff-dashboard":"Main dashboard with Admin",admin:"Admin directory",users:"User Management",
    "initial-detail":"Account inspection",roles:"Roles & Permissions","role-editor":"Create a custom role",
    "assign-role":"Administrator assigning a custom role","assigned-role":"Assignment complete",
    plans:"Membership Management",allowances:"Account Allowances","allowance-detail":"Individual entitlements",
    detail:"Account after grants",activity:"Activity Logs",overview:"System Overview"
  },
  "Review before confirming":{
    confirm:"Membership change","confirm-worlds":"Additional personal Worlds","confirm-campaigns":"Additional Campaigns",
    "confirm-storage":"Storage add-on",manual:"Administrative grant",impact:"Plan impact test","rate-impact":"Monthly rate test"
  },
  "Guidance and mobile":{
    "search-tip":"Search guidance","user-tour-1366":"User Management tour","user-tour-360":"Mobile tour",
    "mobile-confirm":"Confirm storage","account-profile-mobile":"My Profile","account-membership-mobile":"Benefits",
    "account-settings-mobile":"Settings","account-security-mobile":"Security","account-preferences-mobile":"Preferences",
    "admin-mobile":"Admin","admin-users-mobile":"User Management","account-detail-controls-mobile":"Account tools",
    "admin-roles-controls-mobile":"Permission editor","admin-memberships-mobile":"Memberships",
    "admin-allowances-mobile":"Allowances","admin-activity-mobile":"Activity","admin-overview-mobile":"Overview"
  }
};

export async function review(folder,groups=gallery,title="Phase 1",caption="Plan and price changes shown in reviews are tests only."){
  const sections=[];
  for(const [group,entries] of Object.entries(groups)){
    const cards=[];
    for(const [file,label] of Object.entries(entries)){
      await access(folder+file+".png");
      cards.push(`<a href="${file}.png"><img loading="lazy" src="${file}.png" alt=""><span>${label}</span></a>`);
    }
    sections.push(`<section><h2>${group}</h2><div>${cards.join("")}</div></section>`);
  }
  await writeFile(folder+"review.html",`<!doctype html><html lang="en"><meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1"><title>Serrian Tide · ${title} review</title>
  <style>
    body{color:#ebe9ff;background:#0e0d1e;margin:4vw auto;padding:0 5vw;max-width:1300px;font:1rem/1.5 system-ui,sans-serif}
    h1,h2{font-family:Georgia,serif;color:#ffda87}h2{margin:2em 0 .8em}p{max-width:75ch}
    div{display:grid;gap:1.2em;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr))}
    a{border:1px solid #534468;border-radius:1rem;background:#1b192f;overflow:hidden;color:inherit;text-decoration:none}
    a:hover,a:focus-visible{outline:3px solid #ffda87}span{display:block;padding:1rem}
    img{display:block;width:100%;height:195px;object-fit:cover;object-position:top;background:#080812}
  </style><main><h1>Serrian Tide · ${title}</h1><p>Choose an image to see it at full size. These examples use disposable accounts in an isolated database. ${caption}</p>
  ${sections.join("")}</main></html>`);
}
