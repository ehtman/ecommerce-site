# Export sales CSV – /admin/reports

The admin clicks "Export CSV" on the Reports page. The CSV is built in the browser from the report already on screen; no request is sent.

```mermaid
flowchart TD
    U["Admin clicks Export CSV<br/>ReportsPage.jsx PageHeader Button"] --> DQ{"loading or report.rows empty?"}
    DQ -->|Yes| DIS["Button disabled<br/>nothing happens"]
    DQ -->|No| EX["exportCsv"]
    EX --> RW["rows = header Period, Orders, Items sold, Revenue Rs, Average order Rs<br/>+ one row per report.rows entry"]
    RW --> DC["downloadCsv shopease-sales-from-to-to.csv, rows<br/>utils/format.js"]
    DC --> ES["escape every cell: wrap in quotes, double inner quotes<br/>null or undefined becomes empty"]
    ES --> JN["join cells with commas, rows with newlines"]
    JN --> BL["new Blob csv, type text/csv<br/>URL.createObjectURL"]
    BL --> LK["hidden anchor: href blob URL, download = filename<br/>link.click"]
    LK --> SV["browser saves the file"]
    SV --> RV["URL.revokeObjectURL frees memory"]
```

**Files involved:** `src/pages/admin/ReportsPage.jsx` (exportCsv, Export CSV button), `src/utils/format.js` (downloadCsv).
