# AquaRoute

AquaRoute is an intelligent irrigation scheduling simulator for sugarcane farms. It demonstrates priority queues, circular queues, linked lists, stacks, graph traversal (BFS, DFS, shortest path, and outage resilience), open-addressed hashing, sorting (bubble sort & merge sort), binary search, and constrained resource allocation in a polished React dashboard.

## Run locally

```bash
npm install
npm run dev
```

## Run tests

```bash
npm test
```

## Production build

```bash
npm run build
npm run preview
```

## Key Data Structure Modules

- **Farms (`HashTable`, `Searching`, `Sorting`)**: O(1) Farm ID indexing with linear probing & tombstone deletes, O(log n) binary search trace, and live Bubble Sort vs Merge Sort telemetry.
- **Pump Scheduler (`PriorityQueue`, `CircularQueue`, `Stack`, `LinkedList`)**: Max-heap urgency ranking, modulo wrap-around circular pump queue, full snapshot undo stack, linked-list completion log, and constrained FCFS vs Priority comparison.
- **Irrigation Network (`Graph`)**: Adjacency-list BFS/DFS tree visualization, minimum-hop shortest path routing, and interactive pump/junction outage simulation.

## Deploy with Vercel

Import this repository into Vercel with these settings:

- Framework preset: `Vite`
- Build command: `npm run build`
- Output directory: `dist`

No environment variables or backend services are required. Farm data is persisted in the browser with `localStorage`.
