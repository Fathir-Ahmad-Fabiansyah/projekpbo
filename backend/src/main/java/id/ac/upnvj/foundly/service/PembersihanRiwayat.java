package id.ac.upnvj.foundly.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Service
public class PembersihanRiwayat {
    private static final Logger LOG = LoggerFactory.getLogger(PembersihanRiwayat.class);
    private static final ZoneId WIB = ZoneId.of("Asia/Jakarta");
    private static final int BATAS_BATCH = 200;
    private final NamedParameterJdbcTemplate jdbc;

    public PembersihanRiwayat(NamedParameterJdbcTemplate jdbc) { this.jdbc = jdbc; }

    @Scheduled(initialDelayString = "${foundly.riwayat.jeda-awal:PT1M}", fixedDelayString = "PT10M")
    @Transactional
    public void bersihkan() {
        // Kunci transaksi mencegah beberapa replika menjalankan batch yang sama.
        if (!Boolean.TRUE.equals(jdbc.getJdbcTemplate().queryForObject(
                "SELECT pg_try_advisory_xact_lock(1842770021)", Boolean.class))) return;

        var batas = Map.of("batas", LocalDateTime.now(WIB).minusDays(7), "jumlah", BATAS_BATCH);
        List<Long> fotoTanggapanKedaluwarsa = jdbc.queryForList("""
                WITH kedaluwarsa AS (
                    SELECT id FROM tanggapan_kehilangan
                    WHERE status IN ('DITOLAK', 'DIBATALKAN') AND diputuskan_at <= :batas
                    ORDER BY id LIMIT :jumlah FOR UPDATE SKIP LOCKED
                )
                DELETE FROM tanggapan_kehilangan WHERE id IN (SELECT id FROM kedaluwarsa) RETURNING foto_id
                """, batas, Long.class);
        hapusFotoTanpaReferensi(fotoTanggapanKedaluwarsa);
        List<Long> klaim = jdbc.queryForList("""
                SELECT k.id FROM klaim k LEFT JOIN penyerahan p ON p.klaim_id = k.id
                WHERE (k.status IN ('DITOLAK', 'DIBATALKAN') AND COALESCE(k.diperiksa_at, k.updated_at) <= :batas)
                   OR (k.status = 'SELESAI' AND p.waktu_penyerahan <= :batas)
                ORDER BY k.id LIMIT :jumlah FOR UPDATE OF k SKIP LOCKED
                """, batas, Long.class);
        if (!klaim.isEmpty()) {
            var data = Map.of("klaim", klaim);
            List<Long> fotoBukti = jdbc.queryForList("SELECT foto_id FROM klaim WHERE id IN (:klaim) AND foto_id IS NOT NULL", data, Long.class);
            jdbc.update("DELETE FROM penyerahan WHERE klaim_id IN (:klaim)", data);
            jdbc.update("DELETE FROM bukti_klaim WHERE klaim_id IN (:klaim)", data);
            jdbc.update("DELETE FROM klaim WHERE id IN (:klaim)", data);
            hapusFotoTanpaReferensi(fotoBukti);
        }

        List<LaporanKedaluwarsa> laporan = jdbc.query("""
                SELECT l.id, l.barang_id, l.foto_id FROM laporan l
                WHERE l.ditutup_at <= :batas
                  AND (l.status IN ('SELESAI', 'DIBATALKAN') OR l.dihapus_at IS NOT NULL)
                  AND l.status <> 'MENUNGGU_PENYERAHAN'
                  AND NOT EXISTS (SELECT 1 FROM klaim k WHERE k.laporan_temuan_id = l.id
                                  OR k.laporan_kehilangan_id = l.id)
                  AND NOT EXISTS (SELECT 1 FROM tanggapan_kehilangan t
                                  WHERE t.laporan_id = l.id AND t.status = 'DIAJUKAN')
                ORDER BY l.id LIMIT :jumlah FOR UPDATE OF l SKIP LOCKED
                """, batas, (row, index) -> new LaporanKedaluwarsa(
                row.getLong("id"), row.getLong("barang_id"), row.getObject("foto_id", Long.class)));
        if (!laporan.isEmpty()) hapusLaporan(laporan);
        if (!klaim.isEmpty() || !laporan.isEmpty()) {
            LOG.info("Riwayat kedaluwarsa dibersihkan: {} klaim, {} laporan", klaim.size(), laporan.size());
        }
    }

    private void hapusLaporan(List<LaporanKedaluwarsa> laporan) {
        var data = Map.of("laporan", laporan.stream().map(LaporanKedaluwarsa::id).toList());
        List<Long> foto = new ArrayList<>();
        for (var item : laporan) if (item.foto() != null) foto.add(item.foto());
        List<Long> fotoTanggapan = jdbc.queryForList("""
                DELETE FROM tanggapan_kehilangan WHERE laporan_id IN (:laporan) RETURNING foto_id
                """, data, Long.class);
        foto.addAll(fotoTanggapan);
        jdbc.update("DELETE FROM laporan WHERE id IN (:laporan)", data);
        jdbc.update("DELETE FROM barang WHERE id IN (:barang)",
                Map.of("barang", laporan.stream().map(LaporanKedaluwarsa::barang).toList()));
        hapusFotoTanpaReferensi(foto);
    }

    private void hapusFotoTanpaReferensi(List<Long> foto) {
        if (!foto.isEmpty()) {
            jdbc.update("""
                    DELETE FROM foto_laporan f WHERE f.id IN (:foto)
                      AND NOT EXISTS (SELECT 1 FROM laporan l WHERE l.foto_id = f.id)
                      AND NOT EXISTS (SELECT 1 FROM tanggapan_kehilangan t WHERE t.foto_id = f.id)
                      AND NOT EXISTS (SELECT 1 FROM klaim k WHERE k.foto_id = f.id)
                    """, Map.of("foto", foto));
        }
    }

    private record LaporanKedaluwarsa(long id, long barang, Long foto) { }
}
