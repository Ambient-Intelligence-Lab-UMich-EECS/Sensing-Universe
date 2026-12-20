# How Sensing Universe selects papers and calculates rankings

[Quarterly updates](UPDATES.md) · [Rankings](https://ambient-intelligence-lab-umich-eecs.github.io/Sensing-Universe/Sensing-Universe.html?view=ranking) · [Overview](https://ambient-intelligence-lab-umich-eecs.github.io/Sensing-Universe/Sensing-Statistics.html)

## Paper selection

We look for ubiquitous and wearable sensing research that uses measurements to infer properties, behavior or states of people, objects or environments. For each paper we ask what was measured, which sensors supplied the evidence and what the study inferred. We check the title and abstract and consult the paper when those details are unclear.

### Venue policy

We prioritize venues on the [CSRankings list](https://csrankings.org/) and retain supplementary sources relevant to sensing. We check each paper for a sensing contribution regardless of venue.

| Scope | Venues |
|---|---|
| First search | CHI, UIST, MobiCom, MobiSys, SenSys and the UbiComp family, including historical Pervasive proceedings and IMWUT |
| Other priority venues in the collection | NSDI, SIGCOMM, CCS, NDSS, IEEE S&P, USENIX Security, CVPR, ICCV, ECCV, SIGGRAPH, ICRA, IROS, RTSS and WWW |
| Supplementary sources | ISWC, IPSN, MobileHCI, INFOCOM, CoNEXT, ICDCS, CoRL and Science Robotics |
| Excluded venues | IUI, ITS, MobiHoc and SECON |

We check publication tracks and distinguish main papers, archival notes, posters, demos and invited material. We count a journal article and its conference presentation once. We use the DOI where available and compare bibliographic keys, titles, author order and pages when identifiers are missing or disagree. When an IPSN paper has both ACM and IEEE DOI registrations, we use the verified ACM DOI and retain the IEEE DOI as an alias. If there is no confirmed ACM registration, we keep the available identifier.

For comparisons with CSRankings, we apply its [research and length criteria](https://csrankings.org/faq.html) and [venue-specific exceptions](https://github.com/emeryberger/CSrankings/blob/gh-pages/util/csrankings.py). A relevant short note can remain in the wider collection while falling outside that comparison.

We check abstracts for incomplete text, unrelated content, duplicate text and publisher navigation. We consult the publisher or author manuscript to resolve flagged records when available.

## Reading coverage

The full library and the venue analysis have different scopes. In the December 2026 snapshot, the library contains **4,078 papers** from 1995–2026. Of these, 3,430 fall in the 2012–2026 venue analysis window. Within that window, 3,149 library papers match the 18,879 publications on the [tracked publication list](statistics/publication-scope.csv) by DOI. For the 2016–2026 default, the library contains 2,923 papers, including 2,691 matches to 15,785 tracked publications. Historical papers outside the inventory appear in the library and year counts without a coverage estimate.

Across the full publication inventory, **16.68%** measures the share of the tracked publications represented in the library. The denominator includes research on other topics. This percentage cannot tell us how many relevant sensing papers remain undiscovered. Coverage stays blank when a venue has no verified publication total. See [venue counts](statistics/by-venue.csv) and [yearly counts](statistics/by-year.csv).

## Reading rankings

Rankings open on universities worldwide, sorted by **Adjusted**, with the same rolling window as Statistics. The default starts ten years before the current year in Ann Arbor and includes both endpoints. In 2026, that means 2016–2026. You can change either endpoint to explore older years. The year range filters papers. The affiliation reflects the latest reviewed snapshot, so moving institutions can change where earlier work receives credit.

| Measure | Author | University |
|---|---|---|
| **Papers** | One per distinct matching paper linked to the author's ORCID. | One per distinct paper with at least one matched faculty author at that university. |
| **Adjusted** | For a paper with N byline positions, each distinct linked ORCID receives 1/N once. All positions count toward N, including unlinked ones. | Add the shares of the university's matched faculty on each paper. With k matched faculty coauthors, the university receives k/N. |

For example, on a four-author paper, two matched faculty members at the same university each earn 0.25. Their university earns **0.50 adjusted credit and one paper**. If a third author has no linked ORCID, that share stays unassigned.

All authors with a linked ORCID qualify for author rankings. For university rankings we use one current faculty appointment per person. Reviewed university profiles take precedence, followed by the most recently started eligible open appointment on ORCID. We include emeritus faculty. Visiting and adjunct roles and unresolved ties across institutions receive no university credit. Publication-time affiliations remain on the paper.

A region filter recalculates ranks. Searching by name or ORCID preserves the ranks in that selection. Equal scores share a rank, so two first-place scores are followed by third place. Adjusted scores are compared at twelve decimal places, displayed at two and exported at six.

Sensing Universe uses fractional authorship credit and its own collection and faculty records. Its tables describe this collection and are independent of official CSRankings results. The [ranking code](pages/catalog/rankings.js) and [faculty matching rules](tools/build-faculty.mjs) are available for inspection.
