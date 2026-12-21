# How Sensing Universe selects papers and calculates rankings

[Quarterly updates](UPDATES.md) · [Rankings](https://ambient-intelligence-lab-umich-eecs.github.io/Sensing-Universe/Sensing-Universe.html?view=ranking) · [Overview](https://ambient-intelligence-lab-umich-eecs.github.io/Sensing-Universe/Sensing-Statistics.html)

## Paper selection

We look for ubiquitous and wearable sensing research that uses measurements to infer properties, behavior or states of people, objects or environments. For each paper we ask what was measured, which sensors supplied the evidence and what the study inferred. We check the title and abstract and consult the paper when those details are unclear.

### Venue policy

We prioritize venues on the [CSRankings list](https://csrankings.org/) and retain supplementary sources relevant to sensing. We check each paper for a sensing contribution regardless of venue.

| Scope | Venues |
|---|---|
| First search | CHI, UIST, MobiCom, MobiSys, SenSys, UbiComp and IMWUT |
| Other priority venues in the collection | NSDI, SIGCOMM, CCS, NDSS, IEEE S&P, USENIX Security, CVPR, ICCV, ECCV, SIGGRAPH, ICRA, IROS, RTSS and WWW |
| Supplementary sources | ISWC, IPSN, MobileHCI, INFOCOM, CoNEXT, ICDCS, CoRL and Science Robotics |
| Excluded venues | IUI, ITS, MobiHoc, SECON and the standalone Pervasive conference |

We count research articles and archival research papers, including eligible research notes. Posters, demonstrations, work-in-progress, companion abstracts, separate industry case tracks, design exhibitions, workshops, keynotes and editorial material are outside the collection and its research denominators. We check the program or proceedings for each edition and set unclear cases aside. A demonstration included in a research paper does not disqualify the paper. We count a journal article and its conference presentation once. We use the DOI where available and compare bibliographic keys, titles, author order and pages when identifiers are missing or disagree. When an IPSN paper has both ACM and IEEE DOI registrations, we use the verified ACM DOI and retain the IEEE DOI as an alias. If there is no confirmed ACM registration, we keep the available identifier.

For comparisons with CSRankings, we apply its [research and length criteria](https://csrankings.org/faq.html) and [venue-specific exceptions](https://github.com/emeryberger/CSrankings/blob/gh-pages/util/csrankings.py). A relevant short note can remain in the wider collection while falling outside that comparison.

A candidate already on a review list still needs a decision. For each release, we reconcile approved papers with published keys and DOI aliases and check that excluded tracks remain absent. We check abstracts for incomplete text, unrelated content, duplicate text and publisher navigation. We consult the publisher or author manuscript to resolve flagged records when available.

## Reading coverage

The full library and the venue analysis have different scopes. In the December 2026 snapshot, the library contains **5,520 papers** from 1995–2026. Of these, 4,927 fall in the 2012–2026 venue analysis window. Within that window, 4,660 library papers match the 18,820 publications on the [tracked publication list](statistics/publication-scope.csv) by DOI. For the 2016–2026 Overview window, the library contains 4,150 papers, including 3,927 matches to 15,726 tracked publications. Historical papers outside the inventory appear in the library and year counts without a coverage estimate.

Across the full publication inventory, **24.76%** measures the share of the tracked publications represented in the library. The denominator includes research on other topics. This percentage cannot tell us how many relevant sensing papers remain undiscovered. Coverage stays blank when a venue has no verified publication total. See [venue counts](statistics/by-venue.csv) and [yearly counts](statistics/by-year.csv).

## Reading rankings

Expand an author in either ranking to open the papers behind the displayed count. That list and its CSV use the same years, venues, modalities, data tags and signal use as the table. The separate **unfiltered** link shows every paper in this collection linked to the same ORCID, including earlier years. A region limits which authors or universities appear in the table.

Rankings open on universities worldwide, sorted by **Adjusted**. The default includes only the [CSRankings venues](https://csrankings.org/) represented in the collection. The venue filter selects publications by venue name. It does not apply the official ranking’s individual paper or faculty eligibility rules. UbiComp and IMWUT share one control. We exclude the standalone Pervasive proceedings and keep the joint UbiComp proceedings.

In 2016–2026 the preset includes 3,658 papers. **Venues → All** includes the eight supplementary venues and brings this total to 4,150 papers, the same period and scope shown in Overview. **Reset** restores the default venues and years.

Rankings use the same rolling 10-year span as Statistics. The default starts ten years before the current year in Ann Arbor and includes both endpoints. In 2026, that means 2016–2026. You can change either endpoint to explore older years. The year range filters papers. The affiliation reflects the latest reviewed snapshot, so moving institutions can change where earlier work receives credit.

| Measure | Author | University |
|---|---|---|
| **Papers** | One per distinct matching paper linked to the author's ORCID. | One per distinct paper with at least one matched faculty author at that university. |
| **Adjusted** | For a paper with N byline positions, each distinct linked ORCID receives 1/N once. All positions count toward N, including unlinked ones. | Add the shares of the university's matched faculty on each paper. With k matched faculty coauthors, the university receives k/N. |

For example, on a four-author paper, two matched faculty members at the same university each earn 0.25. Their university earns **0.50 adjusted credit and one paper**. If a third author has no linked ORCID, that share stays unassigned.

All authors with a linked ORCID qualify for author rankings. For university rankings we use one current faculty appointment per person. Reviewed university profiles take precedence, followed by the most recently started eligible open appointment on ORCID. We include emeritus faculty. Visiting and adjunct roles and unresolved ties across institutions receive no university credit. Publication-time affiliations remain on the paper.

A region filter recalculates ranks. Searching by name or ORCID preserves the ranks in that selection. Equal scores share a rank, so two first-place scores are followed by third place. Adjusted scores are compared at twelve decimal places, displayed at two and exported at six.

Sensing Universe uses fractional authorship credit and its own collection and faculty records. Its tables describe this collection and are independent of official CSRankings results. The [ranking code](pages/catalog/rankings.js) and [faculty matching rules](tools/build-faculty.mjs) are available for inspection.
