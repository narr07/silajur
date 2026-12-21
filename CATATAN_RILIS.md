### SiLajur 0.8.2 - Perbaikan jenis belanja SPJ dan rekening penerima SI

Paket belanja barang tidak lagi salah dianggap belanja modal, dan rekening penerima SI kini lebih mudah dipilih tanpa ikut menyimpan VA SIPLah.

#### Perbaikan:
- **Jenis belanja di Kelengkapan SPJ.** Belanja modal kini ditentukan dari kode rekening 5.2. Paket 5.1 yang memuat kata seperti "peralatan", "rak", atau "printer" (mis. papan tulis di rekening Komponen-Komponen Peralatan) masuk belanja barang dengan daftar dokumen yang sesuai.
- **VA SIPLah tidak jadi rekening tetap.** Virtual Account dari Impor Invoice PDF hanya berlaku untuk satu pesanan, jadi tidak lagi disimpan sebagai rekening penerima. VA yang terlanjur tersimpan dibuang otomatis.

#### Perubahan:
- **Pilih penerima SI lebih cepat.** Klik kolom Atas Nama Rekening, daftar penerima yang pernah diisi langsung muncul lengkap dengan bank dan nomor rekeningnya. Pilih nama, bank dan nomor rekening terisi sendiri.
