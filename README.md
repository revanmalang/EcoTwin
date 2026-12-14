# EcoTwin

Digital twin lantai produksi dengan simulator energi, biaya listrik, dan emisi karbon. Data sensor simulasi.

## Menjalankan
    npm install
    npm run dev
Deploy: `vercel deploy`, tanpa environment variable.

## Struktur folder
    app/         layout.tsx, page.tsx (loop data 1 detik), globals.css
    components/  FactoryMap, MachinePanel, Simulator, Advisor, LoadChart
    lib/         sim.ts (model murni), store.ts (state Zustand)

## Arsitektur state
    setInterval -> store.tick() -> machines, history
    slider / tombol -> store.setScenario() / patch() / apply()
    machines + scenario -> evaluate() dan advise() -> UI

- Store hanya menyimpan data mentah: machines, scenario, selected, online, minute, history (40 titik).
- Profit, biaya, emisi, bottleneck, dan rekomendasi dihitung saat render, jadi tidak bisa basi.
- Asumsi harga, tarif, dan faktor emisi ada di `lib/sim.ts`.

## Alasan desain
Gelap slate/zinc untuk ruang kontrol; amber untuk aksi dan peringatan, emerald normal, merah gangguan.
IBM Plex Sans berkarakter teknik dengan angka sejajar. Garis hazard menandai jalur material seperti di lantai pabrik.
