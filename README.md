# AGRIPV

Reviewed public static site for https://agripv.spfi.co.il. Publish the main branch root with GitHub Pages.

This repository contains public website output only. Editorial drafts, private source bundles and credentials are excluded. Content and image rights remain with their respective owners; this repository does not grant a blanket reuse license.

## GovMap distribution boundary
The public-space solar and industrial-rooftop potential layers are link-only. Written terms permit attributed non-commercial educational and scientific display with the non-commercial notice visible. They do not establish permission for bulk redistribution; serving the complete JSON from a static site is not display-only. Commercial use requires separate written authorization. The link is not permission to use the data commercially.

This repo does not distribute those polygons or estimates, and the map's CSV/GeoJSON pipeline rejects those records even if they are supplied directly. Before merging any generated snapshot, run `node scripts/check-govmap-boundary.mjs data`; the PR check runs it automatically. Keep the GovMap source links/rights notes, not the raw layers or their aggregates.

This static repo does not generate paid deliverables or model inputs. Before using the private SPFI publisher or any paid pipeline, run the same boundary check against the staged site data, and require rights/lineage checks before materializing paid pilots, reports, downloads, screenshot scenes, model inputs or licensing bundles. Block the two GovMap layers and derivatives, including repackaged or joined values. GovMap-free does not mean cleared for commercial use. The restriction also applies to historical copies and third-party tools.

The paid-workflow guard is `node scripts/check-paid-lineage.mjs received-manifest.json`. It rejects missing sources, uncleared lineage and known GovMap sources even if a commercial-clearance flag is set. Give it an array of `{artifact, use, sources:[{sourceId, commercialUse:"cleared", authorizationRef, url}]}` entries before producing outputs. Record every upstream source of each derived artifact; `authorizationRef` points to the private rights evidence, not a credential or a copy of the evidence. This check is not wired into pipelines outside this repository.

Newsletter signup and private contact require owner-configured services. Map layers are dated evidence and modelled potential, not a live operating-status feed.

Data in `data/` is produced by SPFI's data pipeline and updated through pull requests. The map's "How to read this map" panel lists each dataset's date, source and terms of use.

### Regional Evidence Coverage

The National Potential panel compares counts from the published candidate shortlist, statutory AGRO records and reviewed project evidence. These are different universes, not a construction funnel or a capacity estimate. Candidate locations use representative points in the versioned public-domain [geoBoundaries Israel ADM1 dataset](https://www.geoboundaries.org/api/current/gbOpen/ISR/ADM1/), rounded to five decimals; plan and project district labels map to the same six reporting bins. Unassigned or multi-district entries are not forced into a district. The Golan Heights inset is separate: AGRO committee 219, explicit Golan candidate authorities, and exact-plan or explicit district evidence for built sites. Built sites require a dated public commissioning/operational claim with independent corroboration; research pilots, construction and developer-only claims are excluded. No comparable DC MWp total is currently available.

Test with `node --test tests/*.test.mjs design/*.test.mjs`.
