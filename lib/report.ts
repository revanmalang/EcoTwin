import { dk, payroll, statusOf, useHr } from "./hr";
import { useOps } from "./ops";
import { Cell, xlsx } from "./xlsx";

export const HELP: Record<string, string> = {
  "Registrasi karyawan": "Isi semua kotak, lalu tekan Daftarkan karyawan. Nomor induk dibuat otomatis.",
  "Data karyawan": "Daftar karyawan. Ketik nama di kotak pencarian untuk menemukan seseorang.",
  "Akun pengguna": "Buat akun untuk staf, pilih perannya, atau matikan akun yang tidak dipakai.",
  "Upload berkas": "Pilih karyawan, pilih jenis berkas, lalu pilih file dari HP atau komputer.",
  "Log aktivitas": "Catatan siapa melakukan apa dan kapan.",
  Dasbor: "Ringkasan hari ini. Lihat bagian Perlu tindakan lebih dulu.",
  Karyawan: "Tekan Detail untuk melihat data lengkap. Shift bisa diganti langsung.",
  Absensi: "Isi jam masuk dan pulang, atau tekan tombol Masuk sekarang.",
  "Cuti & Lembur": "Catat pengajuan di formulir, lalu tekan Setujui atau Tolak.",
  Penggajian: "Pilih bulan, periksa angkanya, lalu tekan Bayar. Angka gaji ini perkiraan.",
  "Kontrak & Kinerja": "Perpanjang kontrak yang hampir habis dan isi nilai kinerja 0 sampai 100.",
  "Order Produksi": "Buat perintah produksi: barang apa, berapa banyak, dan kapan harus selesai.",
  "Kebutuhan Material": "Lihat bahan yang kurang, lalu tekan Ajukan PR (permintaan beli).",
  "Permintaan Beli": "Daftar barang yang diminta untuk dibeli beserta statusnya.",
  Stok: "Jumlah barang di gudang. Status Menipis berarti perlu dibeli lagi.",
  Transaksi: "Catat setiap barang yang masuk atau keluar gudang.",
  Opname: "Hitung barang di rak, ketik hasilnya, lalu tekan Sesuaikan.",
  "Input Hasil": "Masukkan jumlah barang yang jadi dan yang rusak (scrap).",
  "Laporan Output": "Bandingkan target dengan hasil produksi.",
  Inspeksi: "Masukkan jumlah barang yang diperiksa dan yang cacat.",
  "Statistik Defect": "Persentase barang cacat tiap order. Makin rendah makin baik.",
  "Tiket Kerusakan": "Laporkan mesin rusak, lalu perbarui statusnya sampai selesai.",
  "Jadwal PM": "Jadwal servis rutin mesin. Tekan PM selesai setelah diservis.",
  Insiden: "Laporkan kejadian berbahaya dan tulis tindakan perbaikannya.",
  "Inspeksi APD": "Catat berapa pekerja yang memakai alat pelindung lengkap.",
  "Persetujuan Pembelian": "Setujui atau tolak permintaan beli.",
  "Biaya Produksi": "Biaya bahan untuk tiap order produksi.",
  "Ringkasan Gaji": "Total gaji per departemen pada bulan yang dipilih.",
};

export function exportRole(role: string) {
  const h = useHr.getState(), o = useOps.getState(), today = dk(new Date()), month = today.slice(0, 7);
  const name = (c: string) => o.items.find((i) => i.code === c)?.name ?? c;
  const S = (n: string, head: string[], rows: Cell[][]) => ({ name: n, rows: [head, ...rows] });
  const emps = () => S("Karyawan", ["NIP", "Nama", "Departemen", "Jabatan", "Status", "Shift", "Tanggal masuk", "Aktif"], h.emps.map((e) => [e.nip, e.name, e.dept, e.pos, e.type, e.shift, e.join, e.active ? "Ya" : "Tidak"]));
  const orders = () => S("Order", ["WO", "Produk", "Target", "Hasil", "Scrap", "Jatuh tempo", "Line", "Status"], o.orders.map((x) => [x.no, x.product, x.qty, x.done, x.scrap, x.due, x.line, x.status]));
  const stok = () => S("Stok", ["Kode", "Nama", "Kategori", "Stok", "Satuan", "Minimum"], o.items.map((i) => [i.code, i.name, i.cat, i.stock, i.unit, i.min]));
  const prs = () => S("Permintaan beli", ["Tanggal", "Barang", "Jumlah", "Pemohon", "Status"], o.prs.map((p) => [p.date, name(p.code), p.qty, p.by, p.status]));
  const gaji = () => S(`Gaji ${month}`, ["NIP", "Nama", "Departemen", "Gaji bersih (perkiraan)"], h.emps.filter((e) => e.active).map((e) => [e.nip, e.name, e.dept, Math.round(payroll(e, month, h.att, h.reqs).net)]));
  const map: Record<string, () => { name: string; rows: Cell[][] }[]> = {
    admin: () => [emps(), S("Akun", ["Nama", "Username", "Peran", "Aktif"], h.users.map((u) => [u.name, u.username, u.role, u.active ? "Ya" : "Tidak"])), S("Log", ["Waktu", "Akun", "Aktivitas"], h.logs.map((l) => [l.t, l.who, l.msg]))],
    hrd: () => [emps(), S("Absensi hari ini", ["Nama", "Masuk", "Pulang", "Status"], h.emps.filter((e) => e.active).map((e) => { const r = h.att[today]?.[e.id]; return [e.name, r?.in ?? "", r?.out ?? "", statusOf(e, r, today)]; })), S("Pengajuan", ["Nama", "Jenis", "Mulai", "Selesai", "Status"], h.reqs.map((q) => [h.emps.find((e) => e.id === q.emp)?.name ?? "", q.type, q.from, q.to, q.status])), gaji()],
    ppic: () => [orders(), prs()],
    gudang: () => [stok(), S("Transaksi", ["Tanggal", "Barang", "Jenis", "Jumlah", "Referensi"], o.moves.map((m) => [m.date, name(m.code), m.type, m.qty, m.ref])), prs()],
    produksi: () => [orders()],
    qc: () => [S("Inspeksi", ["Tanggal", "Order", "Sampel", "Cacat", "Catatan"], o.insp.map((i) => [i.date, i.order, i.sample, i.defect, i.note]))],
    maintenance: () => [S("Tiket", ["Tanggal", "Mesin", "Masalah", "Prioritas", "Status"], o.tickets.map((t) => [t.date, t.machine, t.issue, t.prio, t.status])), S("Jadwal PM", ["Mesin", "PM berikutnya", "Interval hari"], o.machines.map((m) => [m.name, m.next, m.every]))],
    k3: () => [S("Insiden", ["Tanggal", "Area", "Jenis", "Kronologi", "Status", "Tindakan"], o.incidents.map((i) => [i.date, i.area, i.type, i.desc, i.status, i.action ?? ""])), S("APD", ["Tanggal", "Area", "Lengkap", "Diperiksa"], o.apd.map((a) => [a.date, a.area, a.passed, a.total]))],
    finance: () => [prs(), orders(), gaji()],
  };
  xlsx(`laporan-${role}-${today}.xlsx`, map[role]());
}
