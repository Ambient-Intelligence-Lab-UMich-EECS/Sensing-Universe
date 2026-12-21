# Sensing Universe

An interactive map and library of ubiquitous and wearable sensing research from the Ambient Intelligence Lab at the University of Michigan.

[Explore Sensing Universe](https://ambient-intelligence-lab-umich-eecs.github.io/Sensing-Universe/) · [Quarterly updates and release history](UPDATES.md) · [Paper selection and rankings](METHODOLOGY.md) · [Suggest a paper](https://ambient-intelligence-lab-umich-eecs.github.io/Sensing-Universe/pages/universe/index.html#suggest)

## Local preview

Run `python3 tools/preview.py` from this directory. Visit [the homepage](http://127.0.0.1:8765/), [the graph](http://127.0.0.1:8765/pages/universe/), [the paper library](http://127.0.0.1:8765/Sensing-Universe.html), [History](http://127.0.0.1:8765/pages/history/index.html) and [Overview](http://127.0.0.1:8765/Sensing-Statistics.html) or [Sensing World](http://127.0.0.1:8765/pages/world/index.html#home). The server listens only on the loopback interface. Use HTTP so that the search worker and 3D models can load.

## Scope

We focus on **ubiquitous sensing** and **wearable sensing**. We include studies that use sensor data to detect, understand, or infer the states, behaviors, or properties of people, objects, or environments. We review the sensing task described in the title and abstract, including work that uses machine learning or multiple input signals.

The 2026-12-20 snapshot spans 1995–2026 and includes 5,520 papers across 29 venues, 12 sensing modalities and 44,085 citation links. Author affiliations refer directly to 1,291 distinct institutions. The paper library and author ranking use 9,805 distinct ORCID iDs. An incomplete or ambiguous author identity stays unlinked. Joint multimodal counts require at least two confirmed input modalities used together. Descriptive data tags alone do not establish a second modality.

Universe, Rankings, History and Overview share the full collection and open with the same filters. In 2026, they show 3,658 papers from 2016–2026 at [CSRankings venues](https://csrankings.org/) represented in our library. The period starts ten years before the current year in Ann Arbor and includes both endpoints. Select all venues to see 4,150 papers in those years. Select all years as well to see all 5,520 papers. Each view supports custom years and venues. Reset returns to the rolling period and default venues.

In 2012–2026, the library contains 4,927 papers. A total of 4,660 DOIs match 18,820 publications from the tracked venues. The overall coverage is the fraction of those publications represented in the library. See [venue totals](statistics/by-venue.csv), [annual totals](statistics/by-year.csv) and [publication records](statistics/publication-scope.csv).

The graph uses the original Sense2Sim Hub paper keys for deep links, including `pages/universe/index.html#chen2021magx`. The [public data](kb.json) omit the review queue and full abstracts. The graph embeds a copy to keep basic browsing available without a separate data request. Sensing World retains the original curated environments. Some scene references have external article links only. See [model credits and licences](CREDITS.md).

## Refreshing a local snapshot

Run `node tools/check-years.cjs` to check the default range and the next year with a temporary dataset.

- `python3 tools/update-universe.py --hub /path/to/Hub/pages/universe/index.html` imports an updated Hub graph. Without the flag it synchronizes the graph from the public JSON file.
- `python3 tools/build-library.py /path/to/local/Sensing-Universe.html` imports the English library and rankings from the local catalog.
- `python3 tools/update-reports.py /path/to/local` copies the cumulative reports and statistics tables.
- `python3 tools/rebuild-universe-search.py` regenerates the local search index. The script documents the required Python packages, Node version and optional abstract input. Keep private datasets outside this checkout.
- `node tools/build-history-metrics.cjs` updates the homepage paper index, full collection counts and full-history input classifications and cross-venue links. Add `--check` to verify the generated files.
- `node tools/build-history-phrases.cjs /path/to/private/kb.json` updates the History phrase index. The browser checks whole phrases against unordered fingerprints of abstract and keyword text. These fingerprints allow membership tests and do not provide encryption.
- After rebuilding the four views and affiliations, run `node tools/check-rankings.cjs --stamp` to version the catalog and the shared filters used by all four pages.
- `python3 tools/check.py` checks the public subsets, links and catalog version offline. It also runs `node tools/check-rankings.cjs` to compare every ORCID's papers and fractional credit with the KB.

## Reading the sensing labels

Each paper has one primary position in the graph. The **Input families** filter also finds a signal when it is part of a joint system. For example, a paper that combines a magnetometer with a microphone appears in **Multimodal**, and matches both **Magnetic** and **Acoustic** under inputs.

- The cross-family count requires `sensing.mode` to be `joint` and at least two different named input families. Training signals, reference measurements, alternatives, unconfirmed channels and sensors used only for comparison do not contribute. The individual signals keep their roles.
- `sensing.fusion` distinguishes physical channels, combinations with digital logs, and combinations involving named measurements such as gaze without a known underlying sensor. Digital logs include keystrokes and app activity. Digitizing an acoustic waveform preserves its acoustic classification.
- Scenario describes where the device is used. Scene describes the process or object being modeled. Use describes the sensing task. Under Physics, **Recorded data** identifies the input data when sensor physics is unspecified. A measured quantity alone does not establish the transducer. Model ratings require their own assessment.
- `annotation.source` records the basis for this check. Older papers were checked for signal use. Their other classifications were carried forward. The local search index includes abstract embeddings for all 5,520 listed papers. Source text and provenance remain in the local review library. `annotation.review` lists unresolved fields, and `annotation.physics` indicates the level of detail. An empty review list means the automated checks found no outstanding issue.
