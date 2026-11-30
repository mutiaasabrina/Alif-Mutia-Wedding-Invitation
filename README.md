# Undangan digital Mutia & Alif

Implementasi React satu halaman yang mengikuti desain Pen.dev `src/MutiaAlif.pen`, termasuk ilustrasi watercolor dari `src/MutiaAlif-assets/`.

## Menjalankan

```bash
npm install
npm run dev
```

Untuk membuat versi produksi, jalankan `npm run build`.

## Personalisasi

- Ganti tanggal, nama keluarga, lokasi, RSVP deadline, dan nomor rekening di `src/main.jsx`.
- Ganti ilustrasi dengan mengubah impor aset di bagian atas `src/main.jsx`.
- Form RSVP saat ini menampilkan konfirmasi di halaman. Sambungkan `onSubmit` ke WhatsApp, Google Sheets, atau backend untuk menyimpan jawaban.

Ilustrasi dibundel secara lokal. Font Cormorant Garamond dan DM Sans dimuat dari Google Fonts, sehingga perlu koneksi internet untuk menampilkannya.
