# 山海食集 · Shan Hai Food Atlas

A Vite + React + TypeScript interactive editorial website built from the supplied dish and route CSV files.

## Run

```bash
npm install
npm run dev
```

## Included
- 105 dish records from `菜品信息表.csv`, with original photos from `images.zip`
- 45 route nodes from `传播路线表.csv`
- Animated section transitions (Framer Motion)
- OpenStreetMap-based route map (city-level approximate coordinates; see note in UI)
- Ingredient frequency view and ingredient-to-dish matching lab
- Searchable dish atlas with filters and detail panels

## Data notes
Route rows are nodes, not 20 complete journeys. Coordinates are city-level reference points and broad regional locations are approximate. Ingredient relationships are computed from the supplied ingredient strings.
