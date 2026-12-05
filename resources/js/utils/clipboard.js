/**
 * Salin teks ke clipboard dengan beberapa cara cadangan.
 * Clipboard API bisa tertahan (menunggu izin) di sebagian browser, jadi diberi batas waktu,
 * lalu jatuh ke execCommand, dan terakhir ke dialog prompt agar admin bisa menyalin manual.
 * Mengembalikan false jika semua cara gagal.
 */
export async function copyText(text) {
    try {
        if (navigator.clipboard && window.isSecureContext) {
            await Promise.race([navigator.clipboard.writeText(text), new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 800))]);
            return true;
        }
    } catch {
        // lanjut ke cara cadangan
    }

    try {
        const area = document.createElement('textarea');
        area.value = text;
        area.setAttribute('readonly', '');
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(area);
        if (ok) return true;
    } catch {
        // lanjut ke prompt
    }

    try {
        window.prompt('Salin teks berikut:', text);
        return true;
    } catch {
        return false; // browser tidak mengizinkan clipboard maupun prompt
    }
}
