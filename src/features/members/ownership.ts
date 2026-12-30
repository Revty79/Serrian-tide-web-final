// Build from server-fetched records for one specific resource and actor.
export type Context = {
  actor:string; creator:string; owner:string; official:boolean; published:boolean;
  rights:ReadonlySet<"campaign.host"|"participate"|"control"|"edit"|"collaborate"|"use"|"purchase.use"|"redistribute"|"publish"|"session.run">;
};
export function authority(c:Context) {
  const owns=c.actor===c.owner;
  return {owns, created:c.actor===c.creator, collaborates:c.rights.has("collaborate"),
    use:owns||c.rights.has("use")||c.rights.has("purchase.use"), edit:owns||c.rights.has("edit"),
    host:owns||c.rights.has("campaign.host"), participate:c.rights.has("participate"),
    runSession:c.rights.has("session.run"),control:owns||c.rights.has("control"),
    redistribute:c.rights.has("redistribute")};
}
export function eligibleForReview(work:Context, dependencies:Context[], publishing:boolean) {
  return publishing && (authority(work).owns||work.rights.has("publish")) && work.rights.has("redistribute")
    && dependencies.every(dep=>dep.actor===work.actor && dep.rights.has("redistribute"));
}
