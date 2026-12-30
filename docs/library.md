# The Heavens

All active accounts can use the libraries. Choose The Heavens from the dashboard. The six libraries share search, source filters, history and access controls. Artwork is in the navigation inside any library. Campaigns stays closed.

1. Choose Skills, Create Skill, enter a name and select an attribute. With no attribute the source rules make it a Special Ability and clear the tier. Expand Construction for the spell and mechanics editors. Save, then choose Add specialization to continue a branch.
2. In Races or Creatures, expand Skills & attacks, add a link and select that skill. A racial Granted link requires a Special Ability. Create a missing definition from the same field. Save returns with it selected. Cancel discards only the inner draft. Save before navigating away.
3. For artwork, use a still PNG, JPEG or WebP. Set frame columns and direction rows. In Artwork & Sprite Appearance choose the layer, frame and direction starting at zero. Keep the earlier revision if other definitions must retain it.
4. In Derived Abilities, compare acquisition and live requirements separately. Example scores affect only the preview. In Equipment, choose the group in Identity before opening Weapon & armor profiles. Quantities in a shop belong to Worlds.
5. Inspect a record to select old revisions and see usage before archiving. Expand Manage access to give one member a scoped permission. Revoking it removes future access. Access to a definition does not confer permission to its linked records.

## Server handoff

Use a fresh active actor in protectedRead or work. Call catalog(db, actor, optionalId, optionalRevision, search) in src/server/library.ts for visible candidates, filter by kind, use and archive state. Resolve each exact {id,rev} with lookup(db, actor, ref, allowedKinds, purpose). Use purpose use for new associations and view for historical inspection. Check redistribution separately before releasing another author's material. The six kinds are skills, races, creatures, derived-abilities, inventory and equipment. Artwork uses artBytes with the same actor and pin. A stored key like 42@3 means definition 42 at revision 3. Render names separately. Do not use the human name to join records.

Migration 0005 stores the current head and archive flag in library_record. Immutable library_revision rows store the definition, editor, request identity and save digest. library_link pins each relationship by field, target and version. library_access holds member grants. library_asset stores original private bytes against owner, official status and digest. No filesystem uploads or mutable shared asset paths. Guards run inside transactions. Competing saves check the expected revision and identical retries return the committed revision.

## Source register

Use the original table register and the Owner-only category details. Namespace identity by source, table and complete primary key. Track source revision separately. Resolve created_by_user_id via the account crosswalk, reconcile canon authority explicitly, reserve IDs, then transform ordered children in a second pass. Link skill relationships and extensions, race and creature families, forms and grants, derived rules, items by catalog scope, weapon profiles and armor locations. Preserve archives. Verify sprite targets, versioned appearances and collection and asset pins with their matching bytes. Hold unresolved references, rights, ambiguous ownership or conflicts. The synthetic mapping helper never executes an import.

The original website importer specifies STSTandAlone's serrian-tide-creature-seed.json. Only its fifty numeric guidance rows were projected from the locally available seed at 0cdd430d. XP uses the website’s serrian-tide-cr-xp-canon.json in preference to older seed values. No creature or user records were copied. All calculations and controls run independently here.
