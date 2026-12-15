import React, { useState } from 'react';
import { BookText, Loader2, Pencil, Plus, Trash2, X } from 'lucide-react';
import { formatTanggalIndo } from '../data/initialData';
import { KegiatanRecord } from '../types/simagang';

interface JournalPageProps {
  kegiatanList: KegiatanRecord[];
  defaultDate: string;
  onAddKegiatan: (tanggal: string, uraian: string) => Promise<void>;
  onUpdateKegiatan: (kegiatanId: string, tanggal: string, uraian: string) => Promise<void>;
  onDeleteKegiatan: (kegiatanId: string) => Promise<void>;
}

export default function JournalPage({
  kegiatanList,
  defaultDate,
  onAddKegiatan,
  onUpdateKegiatan,
  onDeleteKegiatan,
}: JournalPageProps) {
  const [tanggal, setTanggal] = useState(defaultDate);
  const [uraian, setUraian] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const sorted = [...kegiatanList].sort((a, b) => b.tanggal.localeCompare(a.tanggal));

  const startEdit = (item: KegiatanRecord) => {
    setEditingId(item.id);
    setTanggal(item.tanggal);
    setUraian(item.uraian);
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setTanggal(defaultDate);
    setUraian('');
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = uraian.trim().slice(0, 1000);
    if (clean.length < 3) {
      setError('Uraian kegiatan minimal 3 karakter.');
      return;
    }

    setError('');
    setBusy(true);
    try {
      if (editingId) {
        await onUpdateKegiatan(editingId, tanggal, clean);
        setEditingId(null);
      } else {
        await onAddKegiatan(tanggal, clean);
      }
      setUraian('');
      setTanggal(defaultDate);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5 animate-fadeIn">
      <div>
        <h1 className="font-display text-xl font-bold text-[#0C2148]">
          Jurnal Kegiatan Harian
        </h1>
        <p className="text-xs sm:text-sm text-[#475569] mt-0.5">
          Tambah, ubah, dan pantau catatan aktivitas harian Anda selama di Dishub Banten.
        </p>
      </div>

      {/* Add / Edit Form Card */}
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display font-bold text-sm text-[#0C2148] flex items-center gap-2">
            <BookText className="w-4 h-4 text-[#047857]" />
            <span>{editingId ? 'Ubah Catatan Kegiatan' : 'Tambah Catatan Baru'}</span>
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={cancelEdit}
              className="text-xs font-bold text-[#475569] hover:text-[#0C2148] inline-flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Batal ubah</span>
            </button>
          )}
        </div>

        {error && (
          <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
            {error}
          </p>
        )}

        <div>
          <label className="block text-xs font-bold text-[#0C2148] mb-1.5">Tanggal</label>
          <input
            type="date"
            required
            value={tanggal}
            onChange={(e) => setTanggal(e.target.value)}
            className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono tabular-nums text-[#0F172A] focus:ring-2 focus:ring-[#1E3A6E] outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-[#0C2148] mb-1.5">
            Uraian Kegiatan <span className="text-red-600">*</span>
          </label>
          <textarea
            rows={3}
            required
            minLength={3}
            maxLength={1000}
            value={uraian}
            onChange={(e) => setUraian(e.target.value)}
            placeholder="Contoh: Membantu rekap data trayek angkutan AKDP dan pengarsipan surat masuk..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-[#0F172A] focus:ring-2 focus:ring-[#1E3A6E] outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={busy}
          className="w-full min-h-[48px] h-12 rounded-full bg-[#1E3A6E] hover:bg-[#0C2148] disabled:opacity-60 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          {busy ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : editingId ? (
            <Pencil className="w-4 h-4" />
          ) : (
            <Plus className="w-4 h-4" />
          )}
          <span>{editingId ? 'Simpan Perubahan' : 'Simpan Kegiatan'}</span>
        </button>
      </form>

      {/* Journal List */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-bold text-sm text-[#0C2148]">
            Daftar Catatan ({sorted.length})
          </h2>
        </div>

        {sorted.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 text-center text-xs sm:text-sm text-[#475569]">
            Belum ada catatan kegiatan harian. Tambahkan kegiatan pertama Anda di formulir atas.
          </div>
        ) : (
          <div className="space-y-3">
            {sorted.map((item) => (
              <article
                key={item.id}
                className={`bg-white rounded-2xl border p-4 space-y-2.5 ${
                  editingId === item.id ? 'border-[#1E3A6E] ring-1 ring-[#1E3A6E]' : 'border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#1E3A6E]">
                    {formatTanggalIndo(item.tanggal)}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => startEdit(item)}
                      className="min-h-[36px] px-2.5 py-1 rounded-full bg-[#F1F5F9] hover:bg-slate-200 text-[#0C2148] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Ubah</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDeleteKegiatan(item.id)}
                      aria-label="Hapus catatan kegiatan"
                      className="w-9 h-9 rounded-full hover:bg-red-50 text-slate-400 hover:text-red-600 flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <p className="text-sm text-[#0F172A] leading-relaxed whitespace-pre-line">
                  {item.uraian}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
