# AGRIPV

Reviewed public static site for https://agripv.spfi.co.il. Publish the main branch root with GitHub Pages.

This repository contains public website output only. Editorial drafts, private source bundles and credentials are excluded. Content and image rights remain with their respective owners; this repository does not grant a blanket reuse license.

Newsletter signup and private contact require owner-configured services. Map layers are dated evidence and modelled potential, not a live operating-status feed.

Data in `data/` is produced by SPFI's data pipeline and updated through pull requests. The map's "How to read this map" panel lists each dataset's date, source and terms of use.

### Regional Evidence Coverage

The National Potential panel compares counts from the published candidate shortlist, statutory AGRO records and reviewed project evidence. These are different universes, not a construction funnel or a capacity estimate. Candidate locations use representative points in the versioned public-domain [geoBoundaries Israel ADM1 dataset](https://www.geoboundaries.org/api/current/gbOpen/ISR/ADM1/), rounded to five decimals; plan and project district labels map to the same six reporting bins. Unassigned or multi-district entries are not forced into a district. The Golan Heights inset is separate: AGRO committee 219, explicit Golan candidate authorities, and exact-plan or explicit district evidence for built sites. Built sites require a dated public commissioning/operational claim with independent corroboration; research pilots, construction and developer-only claims are excluded. No comparable DC MWp total is currently available.

Test with `node --test tests/*.test.mjs design/*.test.mjs`.
