import { useState } from 'react';
import {
  ArrowLeft,
  Building2,
  Compass,
  Image as ImageIcon,
  Layers,
  Ship,
  TrafficCone,
  Truck,
  Users,
  X,
  ZoomIn,
} from 'lucide-react';

interface SubPosition {
  jabatan: string;
  nama: string;
  nip: string;
}

interface OrgUnitNode {
  id: string;
  title: string;
  lead: string;
  nip: string;
  summary: string;
  subPositions: SubPosition[];
  duties: string[];
  icon: typeof Building2;
}

const ORG_CHART_PHOTO_URL = '/assets/aistudio/WhatsApp_Image_2026-12-15_at_07.27.51_947f3b2f.jpeg';

const ORG_UNITS: OrgUnitNode[] = [
  {
    id: 'kadis',
    title: 'Kepala Dinas',
    lead: 'TRI NURTOPO, M.T.',
    nip: 'NIP. 19660530 199003 1 003',
    summary:
      'Memimpin perumusan kebijakan teknis, pembinaan, pengawasan, dan penyelenggaraan urusan pemerintahan bidang perhubungan Provinsi Banten.',
    subPositions: [
      {
        jabatan: 'Kelompok Jabatan Fungsional',
        nama: 'Ahli Utama dan Ahli Madya',
        nip: 'Jabatan Fungsional Tertentu',
      },
    ],
    duties: [
      'Menetapkan rencana strategis dan kebijakan perhubungan daerah Provinsi Banten.',
      'Mengkoordinasikan pelaksanaan program Sekretariat, 4 Bidang teknis, dan UPTD.',
      'Menandatangani sertifikat dan surat keterangan resmi Dinas Perhubungan.',
    ],
    icon: Building2,
  },
  {
    id: 'sekretariat',
    title: 'Sekretaris',
    lead: 'Drs. SUSKA DESWIANTO',
    nip: 'NIP. 19691228 199203 1 002',
    summary:
      'Melaksanakan koordinasi penyusunan program, tata usaha, arsip, kepegawaian, serta pelayanan administrasi PKL, Magang, dan Penelitian.',
    subPositions: [
      {
        jabatan: 'Kepala Sub Bagian Umum dan Kepegawaian',
        nama: 'H. TUBAGUS AAN ANDRIAWAN, SE., M.Si.',
        nip: 'NIP. 19770703 200902 1 001',
      },
      {
        jabatan: 'Perencana Ahli Muda',
        nama: 'I. TEDDY HENDRA PRATAMA, S.STP., M.Si.',
        nip: 'NIP. 19830705 200112 1 002',
      },
      {
        jabatan: 'Arsiparis Ahli Pertama',
        nama: 'NURMAWATI, SE., M.M.',
        nip: 'NIP. 19790525 200801 2 006',
      },
    ],
    duties: [
      'Administrasi umum, kepegawaian, surat-menyurat, dan pengelolaan arsip dinas.',
      'Perencanaan program, evaluasi kinerja, dan pelaporan anggaran.',
      'Koordinasi penempatan bidang serta pengesahan sertifikat peserta magang/PKL.',
    ],
    icon: Users,
  },
  {
    id: 'prasarana',
    title: 'Kepala Bidang Prasarana dan Perlengkapan Jalan',
    lead: 'Belum Terisi / Kosong',
    nip: 'Jabatan Kepala Bidang',
    summary:
      'Menyelenggarakan perencanaan teknis, pembangunan, pemasangan, serta pemeliharaan prasarana dan perlengkapan jalan provinsi.',
    subPositions: [
      {
        jabatan: 'Kasi Perlengkapan Jalan',
        nama: 'RAHMATULLAH, S.Kom.',
        nip: 'NIP. 19740903 200112 1 012',
      },
      {
        jabatan: 'Kasi Prasarana Jalan',
        nama: 'Drs. DANI HENDRA',
        nip: 'NIP. 19720602 199202 1 001',
      },
      {
        jabatan: 'Analis Kebijakan Ahli Muda',
        nama: 'YULIUS ANWAR, ATD., M.T.',
        nip: 'NIP. 19690411 199301 1 002',
      },
    ],
    duties: [
      'Penyediaan dan pemeliharaan rambu lalu lintas, marka jalan, pagar pengaman, dan LPJU.',
      'Pengembangan prasarana keselamatan jalan kewenangan Provinsi Banten.',
      'Kajian kebijakan teknis prasarana dan perlengkapan transportasi jalan.',
    ],
    icon: Compass,
  },
  {
    id: 'lalin',
    title: 'Kepala Bidang Lalu Lintas Jalan',
    lead: 'ENTIS BASARI ILYAS, S.Pd., M.M.',
    nip: 'NIP. 19690408 199003 1 001',
    summary:
      'Menyelenggarakan manajemen dan rekayasa lalu lintas jalan provinsi serta pembinaan keselamatan berlalu lintas.',
    subPositions: [
      {
        jabatan: 'Kasi Manajemen dan Rekayasa Lalu Lintas',
        nama: 'ADE NURYASIN, SE., M.Si.',
        nip: 'NIP. 19780105 200112 1 001',
      },
      {
        jabatan: 'Kasi Bina Keselamatan Lalu Lintas',
        nama: 'KHOLID, S.Ag., M.Si.',
        nip: 'NIP. 19710209 200112 1 005',
      },
      {
        jabatan: 'Analis Kebijakan Ahli Muda',
        nama: 'IMAM ADI PRIBADI, S.Sos., M.Si.',
        nip: 'NIP. 19740131 199303 1 003',
      },
    ],
    duties: [
      'Manajemen rekayasa lalu lintas dan pengendalian operasional simpang/ATCS.',
      'Pembinaan keselamatan lalu lintas, sosialisasi tertib jalan, dan audit keselamatan.',
      'Analisis dampak lalu lintas (Andalalin) di ruas jalan Provinsi Banten.',
    ],
    icon: TrafficCone,
  },
  {
    id: 'angkutan',
    title: 'Kepala Bidang Angkutan dan Pengembangan Transportasi',
    lead: 'VERRY JUNANTA, SE., M.Si.',
    nip: 'NIP. 19750616 200112 1 003',
    summary:
      'Mengelola penyelenggaraan angkutan jalan AKDP, angkutan barang, serta pengembangan sistem dan teknologi informasi transportasi.',
    subPositions: [
      {
        jabatan: 'Kasi Angkutan Jalan',
        nama: 'ALDI MOHAMAD PRINALDI, SE., M.M.',
        nip: 'NIP. 19760412 200112 1 002',
      },
      {
        jabatan: 'Kasi Pengembangan Transportasi',
        nama: 'ERIK HERLAMBANG, ST., M.M.',
        nip: 'NIP. 19700827 200112 1 002',
      },
      {
        jabatan: 'Pranata Komputer Ahli Muda',
        nama: 'Belum Terisi / Kosong',
        nip: 'Jabatan Fungsional',
      },
    ],
    duties: [
      'Pembinaan jaringan trayek AKDP, angkutan barang, dan pengawasan muatan jalan.',
      'Pengembangan konektivitas transportasi darat terintegrasi di Provinsi Banten.',
      'Dukungan pengembangan sistem informasi dan digitalisasi layanan transportasi.',
    ],
    icon: Truck,
  },
  {
    id: 'laut_udara',
    title: 'Kepala Bidang Perhubungan Laut, Udara dan Perkeretaapian',
    lead: 'Belum Terisi / Kosong',
    nip: 'Jabatan Kepala Bidang',
    summary:
      'Melaksanakan pembinaan kepelabuhanan regional, angkutan sungai/danau/penyeberangan (ASDP), perhubungan udara, dan perkeretaapian.',
    subPositions: [
      {
        jabatan: 'Kasi Kepelabuhanan dan ASDP',
        nama: 'IMAN WAHYU, SE., M.Si.',
        nip: 'NIP. 19750628 200112 1 003',
      },
      {
        jabatan: 'Kasi Perhubungan Udara dan Perkeretaapian',
        nama: 'USEP HERDIANA, M.M.',
        nip: 'NIP. 19710325 199312 1 004',
      },
      {
        jabatan: 'Analis Kebijakan Ahli Muda',
        nama: 'OPI RAFIUN NAJIKH, S.Kom, M.Si',
        nip: 'NIP. 19810403 201101 1 001',
      },
    ],
    duties: [
      'Pembinaan keselamatan kepelabuhanan dan angkutan penyeberangan regional.',
      'Koordinasi penyelenggaraan layanan perhubungan udara dan perkeretaapian.',
      'Perumusan analisis kebijakan transportasi multimoda laut, udara, dan rel.',
    ],
    icon: Ship,
  },
  {
    id: 'uptd',
    title: 'Kepala UPTD Pengelola Prasarana Perhubungan',
    lead: 'BAYU ADI PUTRANTO, SE., M.M.',
    nip: 'NIP. 19850623 200912 1 002',
    summary:
      'Unit Pelaksana Teknis Daerah yang mengelola operasional harian prasarana perhubungan darat, laut, dan udara di Provinsi Banten.',
    subPositions: [
      {
        jabatan: 'Kasi Sarana Perhubungan Darat dan Pengendalian Angkutan UPTD',
        nama: 'Belum Terisi / Kosong',
        nip: 'Jabatan Kepala Seksi UPTD',
      },
      {
        jabatan: 'Kasi Prasarana Perhubungan Laut dan Perhubungan Udara UPTD',
        nama: 'SUFRIYANTO ASSAGAF, S.E.',
        nip: 'NIP. 19690910 199203 1 007',
      },
      {
        jabatan: 'Kasubag Tata Usaha',
        nama: 'RAHMAT GUNAWAN, S.IP, S.Mn., M.M.',
        nip: 'NIP. 19730706 200112 1 002',
      },
    ],
    duties: [
      'Pengelolaan operasional harian terminal, sarana darat, dan pengendalian angkutan.',
      'Pengelolaan prasarana perhubungan laut dan udara kewenangan provinsi.',
      'Pelayanan tata usaha, retribusi, dan administrasi kepegawaian UPTD.',
    ],
    icon: Building2,
  },
];

interface OrgStructurePageProps {
  onBack?: () => void;
}

export default function OrgStructurePage({ onBack }: OrgStructurePageProps) {
  const [selectedId, setSelectedId] = useState<string>('kadis');
  const [viewTab, setViewTab] = useState<'bagan' | 'foto'>('bagan');
  const [photoZoomOpen, setPhotoZoomOpen] = useState(false);

  const selectedUnit = ORG_UNITS.find((u) => u.id === selectedId) || ORG_UNITS[0];
  const sekretariat = ORG_UNITS.find((u) => u.id === 'sekretariat')!;
  const bidangUnits = ORG_UNITS.filter((u) =>
    ['prasarana', 'lalin', 'angkutan', 'laut_udara'].includes(u.id)
  );
  const uptd = ORG_UNITS.find((u) => u.id === 'uptd')!;

  return (
    <div className="space-y-5 animate-fadeIn">
      {/* Header & Mode Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-start gap-2.5">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label="Kembali ke Beranda"
              className="w-11 h-11 rounded-full bg-white border border-slate-200 flex items-center justify-center text-[#0C2148] hover:bg-slate-50 shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          <div>
            <h1 className="font-display text-lg sm:text-xl font-bold text-[#0C2148]">
              Struktur Organisasi Dishub Banten
            </h1>
            <p className="text-xs sm:text-sm text-[#475569] mt-0.5">
              Bagan Resmi Dinas Perhubungan Provinsi Banten Tahun 2025.
            </p>
          </div>
        </div>

        <div className="inline-flex p-1 bg-slate-200/80 rounded-full self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setViewTab('bagan')}
            className={`min-h-[38px] px-4 rounded-full text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              viewTab === 'bagan'
                ? 'bg-[#1E3A6E] text-white'
                : 'text-[#475569] hover:text-[#0C2148]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Bagan Terstruktur</span>
          </button>
          <button
            type="button"
            onClick={() => setViewTab('foto')}
            className={`min-h-[38px] px-4 rounded-full text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              viewTab === 'foto'
                ? 'bg-[#1E3A6E] text-white'
                : 'text-[#475569] hover:text-[#0C2148]'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>Foto Papan Resmi</span>
          </button>
        </div>
      </div>

      {viewTab === 'foto' ? (
        <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h2 className="font-display font-bold text-sm sm:text-base text-[#0C2148]">
                Foto Papan Struktur Organisasi Resmi Tahun 2025
              </h2>
              <p className="text-xs text-[#475569] mt-0.5">
                Ketuk gambar untuk memperbesar resolusi penuh.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPhotoZoomOpen(true)}
              className="min-h-[40px] px-4 rounded-full bg-[#E8EEF8] text-[#1E3A6E] text-xs font-bold inline-flex items-center justify-center gap-1.5 self-start cursor-pointer"
            >
              <ZoomIn className="w-4 h-4" />
              <span>Perbesar Gambar</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setPhotoZoomOpen(true)}
            className="block w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-900 cursor-zoom-in"
          >
            <img
              src={ORG_CHART_PHOTO_URL}
              alt="Struktur Organisasi Dinas Perhubungan Provinsi Banten Tahun 2025"
              className="w-full h-auto max-h-[600px] object-contain mx-auto"
            />
          </button>
        </section>
      ) : (
        <>
          {/* Mobile Compact Vertical Hierarchy */}
          <section className="md:hidden bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
            <button
              type="button"
              onClick={() => setSelectedId('kadis')}
              className={`w-full p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                selectedId === 'kadis'
                  ? 'bg-[#1E3A6E] text-white border-[#1E3A6E]'
                  : 'bg-[#F8FAFC] text-[#0C2148] border-slate-200'
              }`}
            >
              <p className="text-[11px] font-bold uppercase tracking-wider opacity-80">
                Kepala Dinas Perhubungan
              </p>
              <p className="font-display font-bold text-sm mt-0.5">TRI NURTOPO, M.T.</p>
              <p className="font-mono text-[11px] opacity-85 mt-0.5">
                NIP. 19660530 199003 1 003
              </p>
            </button>

            <div className="pl-3.5 border-l-2 border-slate-200 space-y-2.5">
              <div className="p-2.5 rounded-xl border border-dashed border-slate-300 bg-slate-50 text-[#475569]">
                <p className="font-bold text-[11px] uppercase text-[#0C2148]">
                  Kelompok Jabatan Fungsional
                </p>
                <p className="text-[11px]">Ahli Utama dan Ahli Madya</p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedId('sekretariat')}
                className={`w-full p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                  selectedId === 'sekretariat'
                    ? 'bg-[#1E3A6E] text-white border-[#1E3A6E]'
                    : 'bg-white text-[#0C2148] border-slate-200'
                }`}
              >
                <p className="font-display font-bold text-xs uppercase">Sekretaris</p>
                <p className="font-bold text-sm mt-0.5">{sekretariat.lead}</p>
                <p className="font-mono text-[11px] opacity-80">{sekretariat.nip}</p>
              </button>

              <div className="grid grid-cols-1 gap-2">
                {bidangUnits.map((unit) => {
                  const Icon = unit.icon;
                  const isSelected = selectedId === unit.id;
                  return (
                    <button
                      key={unit.id}
                      type="button"
                      onClick={() => setSelectedId(unit.id)}
                      className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#1E3A6E] text-white border-[#1E3A6E]'
                          : 'bg-white text-[#0C2148] border-slate-200'
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        <Icon
                          className={`w-4 h-4 shrink-0 mt-0.5 ${
                            isSelected ? 'text-amber-300' : 'text-[#1E3A6E]'
                          }`}
                        />
                        <div className="min-w-0">
                          <p className="font-display font-bold text-xs leading-snug">
                            {unit.title}
                          </p>
                          <p className="text-[11px] font-semibold opacity-90 mt-0.5">
                            {unit.lead}
                          </p>
                          <p className="font-mono text-[10px] opacity-75">{unit.nip}</p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setSelectedId('uptd')}
                className={`w-full p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                  selectedId === 'uptd'
                    ? 'bg-[#1E3A6E] text-white border-[#1E3A6E]'
                    : 'bg-amber-50/70 text-amber-950 border-amber-200'
                }`}
              >
                <p className="font-display font-bold text-xs">{uptd.title}</p>
                <p className="text-[11px] font-semibold mt-0.5">{uptd.lead}</p>
                <p className="font-mono text-[10px] opacity-80">{uptd.nip}</p>
              </button>
            </div>
          </section>

          {/* Desktop Visual Org Chart Tree (Matches Official 2025 Board) */}
          <section className="hidden md:block bg-white rounded-2xl border border-slate-200 p-6 overflow-x-auto">
            <div className="min-w-[820px] flex flex-col items-center">
              <div className="text-center mb-4">
                <p className="text-[11px] font-bold uppercase tracking-widest text-[#1E3A6E]">
                  Struktur Organisasi Tahun 2025
                </p>
                <h2 className="font-display font-bold text-base text-[#0C2148]">
                  Dinas Perhubungan Provinsi Banten
                </h2>
              </div>

              {/* 1. Kepala Dinas */}
              <button
                type="button"
                onClick={() => setSelectedId('kadis')}
                className={`w-80 p-4 rounded-xl border text-center transition-colors cursor-pointer ${
                  selectedId === 'kadis'
                    ? 'bg-[#1E3A6E] text-white border-[#1E3A6E]'
                    : 'bg-slate-50 hover:bg-slate-100 text-[#0C2148] border-slate-300'
                }`}
              >
                <p className="text-[11px] font-bold uppercase tracking-wider opacity-80">
                  Kepala Dinas
                </p>
                <p className="font-display font-bold text-base mt-0.5">TRI NURTOPO, M.T.</p>
                <p className="font-mono text-xs opacity-90 mt-0.5">
                  NIP. 19660530 199003 1 003
                </p>
              </button>

              <div className="w-px h-6 bg-slate-300" aria-hidden="true" />

              {/* 2. Kelompok Jabatan Fungsional & Sekretaris + Sub-units */}
              <div className="w-full grid grid-cols-12 gap-4 items-start">
                <div className="col-span-4 flex flex-col items-center pt-4">
                  <div className="w-full p-3.5 rounded-xl border border-dashed border-slate-300 bg-slate-50 text-center">
                    <p className="font-display font-bold text-xs uppercase text-[#0C2148]">
                      Kelompok Jabatan Fungsional
                    </p>
                    <p className="text-xs text-[#475569] mt-1 font-medium">
                      Ahli Utama dan Ahli Madya
                    </p>
                  </div>
                </div>

                <div className="col-span-8 flex flex-col items-center">
                  <button
                    type="button"
                    onClick={() => setSelectedId('sekretariat')}
                    className={`w-80 p-3.5 rounded-xl border text-center transition-colors cursor-pointer ${
                      selectedId === 'sekretariat'
                        ? 'bg-[#1E3A6E] text-white border-[#1E3A6E]'
                        : 'bg-white hover:bg-slate-50 text-[#0C2148] border-slate-300'
                    }`}
                  >
                    <p className="text-[11px] font-bold uppercase tracking-wider opacity-75">
                      Sekretaris
                    </p>
                    <p className="font-display font-bold text-sm mt-0.5">{sekretariat.lead}</p>
                    <p className="font-mono text-[11px] opacity-85 mt-0.5">{sekretariat.nip}</p>
                  </button>

                  <div className="w-px h-4 bg-slate-300" aria-hidden="true" />
                  <div className="w-[78%] h-px bg-slate-300" aria-hidden="true" />

                  <div className="grid grid-cols-3 gap-2.5 w-full">
                    {sekretariat.subPositions.map((sub) => (
                      <div key={sub.jabatan} className="flex flex-col items-center">
                        <div className="w-px h-3 bg-slate-300" aria-hidden="true" />
                        <button
                          type="button"
                          onClick={() => setSelectedId('sekretariat')}
                          className="w-full h-full p-2.5 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-100 text-center cursor-pointer"
                        >
                          <p className="text-[10px] font-bold uppercase text-[#1E3A6E] leading-tight">
                            {sub.jabatan}
                          </p>
                          <p className="text-[11px] font-bold text-[#0F172A] mt-1 leading-tight">
                            {sub.nama}
                          </p>
                          <p className="font-mono text-[10px] text-[#475569] mt-0.5">{sub.nip}</p>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="w-px h-6 bg-slate-300 mt-2" aria-hidden="true" />
              <div className="w-[78%] h-px bg-slate-300" aria-hidden="true" />

              {/* 3. 4 Bidang Columns + Their 3 Sub-Positions */}
              <div className="grid grid-cols-4 gap-3 w-full">
                {bidangUnits.map((unit) => {
                  const Icon = unit.icon;
                  const isSelected = selectedId === unit.id;
                  return (
                    <div key={unit.id} className="flex flex-col items-center">
                      <div className="w-px h-5 bg-slate-300" aria-hidden="true" />
                      <button
                        type="button"
                        onClick={() => setSelectedId(unit.id)}
                        className={`w-full p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#1E3A6E] text-white border-[#1E3A6E]'
                            : 'bg-white hover:bg-slate-50 text-[#0F172A] border-slate-300'
                        }`}
                      >
                        <Icon
                          className={`w-4 h-4 mb-1.5 ${
                            isSelected ? 'text-amber-300' : 'text-[#1E3A6E]'
                          }`}
                        />
                        <p className="font-display font-bold text-xs leading-snug">{unit.title}</p>
                        <p
                          className={`text-[11px] font-semibold mt-1.5 leading-tight ${
                            isSelected ? 'text-amber-200' : 'text-[#0C2148]'
                          }`}
                        >
                          {unit.lead}
                        </p>
                        <p
                          className={`font-mono text-[10px] mt-0.5 ${
                            isSelected ? 'text-slate-200' : 'text-[#475569]'
                          }`}
                        >
                          {unit.nip}
                        </p>
                      </button>

                      {/* Sub-units stacked cleanly underneath each Bidang */}
                      <div className="w-full pl-2.5 border-l-2 border-slate-200 mt-2 space-y-1.5">
                        {unit.subPositions.map((sub) => (
                          <button
                            key={sub.jabatan}
                            type="button"
                            onClick={() => setSelectedId(unit.id)}
                            className="w-full p-2.5 rounded-lg border border-slate-200 bg-[#F8FAFC] hover:bg-slate-100 text-left cursor-pointer"
                          >
                            <p className="text-[10px] font-bold text-[#1E3A6E] leading-tight">
                              {sub.jabatan}
                            </p>
                            <p className="text-[11px] font-semibold text-[#0F172A] mt-0.5 leading-tight">
                              {sub.nama}
                            </p>
                            <p className="font-mono text-[10px] text-[#475569] mt-0.5">{sub.nip}</p>
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="w-px h-6 bg-slate-300 mt-2" aria-hidden="true" />

              {/* 4. UPTD Pengelola Prasarana Perhubungan */}
              <button
                type="button"
                onClick={() => setSelectedId('uptd')}
                className={`w-[420px] p-3.5 rounded-xl border text-center transition-colors cursor-pointer ${
                  selectedId === 'uptd'
                    ? 'bg-[#1E3A6E] text-white border-[#1E3A6E]'
                    : 'bg-amber-50/80 hover:bg-amber-50 text-amber-950 border-amber-300'
                }`}
              >
                <p className="font-display font-bold text-xs uppercase">{uptd.title}</p>
                <p className="font-bold text-sm mt-0.5">{uptd.lead}</p>
                <p className="font-mono text-[11px] opacity-85 mt-0.5">{uptd.nip}</p>
              </button>

              <div className="w-px h-4 bg-slate-300" aria-hidden="true" />
              <div className="w-[68%] h-px bg-slate-300" aria-hidden="true" />

              <div className="grid grid-cols-3 gap-3 w-[82%]">
                {uptd.subPositions.map((sub) => (
                  <div key={sub.jabatan} className="flex flex-col items-center">
                    <div className="w-px h-3 bg-slate-300" aria-hidden="true" />
                    <button
                      type="button"
                      onClick={() => setSelectedId('uptd')}
                      className="w-full h-full p-3 rounded-xl border border-amber-200 bg-amber-50/40 hover:bg-amber-50 text-center cursor-pointer"
                    >
                      <p className="text-[10px] font-bold text-amber-900 leading-tight">
                        {sub.jabatan}
                      </p>
                      <p className="text-[11px] font-bold text-[#0F172A] mt-1 leading-tight">
                        {sub.nama}
                      </p>
                      <p className="font-mono text-[10px] text-[#475569] mt-0.5">{sub.nip}</p>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Selected Unit Detail Panel */}
          <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-[#1E3A6E]">Detail Unit Kerja Dishub Banten</p>
                <h2 className="font-display text-lg font-bold text-[#0C2148] mt-0.5">
                  {selectedUnit.title}
                </h2>
                <p className="text-sm font-semibold text-[#0F172A] mt-1">{selectedUnit.lead}</p>
                <p className="font-mono text-xs text-[#475569]">{selectedUnit.nip}</p>
              </div>
            </div>

            <p className="text-sm text-[#475569] leading-relaxed">{selectedUnit.summary}</p>

            {selectedUnit.subPositions.length > 0 && (
              <div className="pt-3 border-t border-slate-100 space-y-2.5">
                <h3 className="text-xs font-bold text-[#475569] uppercase tracking-wider">
                  Pejabat &amp; Jabatan Fungsional di Unit Ini
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {selectedUnit.subPositions.map((sub) => (
                    <div
                      key={sub.jabatan}
                      className="p-3 rounded-xl border border-slate-200 bg-[#F8FAFC] space-y-1"
                    >
                      <p className="text-[11px] font-bold text-[#1E3A6E] leading-snug">
                        {sub.jabatan}
                      </p>
                      <p className="text-xs font-bold text-[#0F172A] leading-snug">{sub.nama}</p>
                      <p className="font-mono text-[11px] text-[#475569]">{sub.nip}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-3 border-t border-slate-100">
              <h3 className="text-xs font-bold text-[#475569] mb-2 uppercase tracking-wider">
                Tugas &amp; Fungsi Utama
              </h3>
              <ul className="space-y-1.5 text-xs sm:text-sm text-[#0F172A] list-disc pl-4">
                {selectedUnit.duties.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            </div>
          </section>
        </>
      )}

      {/* Fullscreen Zoom Modal for Official Org Chart Photo */}
      {photoZoomOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-xs flex flex-col p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex items-center justify-between text-white pb-3 max-w-6xl mx-auto w-full">
            <div>
              <p className="font-display font-bold text-sm">
                Struktur Organisasi Dinas Perhubungan Provinsi Banten Tahun 2025
              </p>
              <p className="text-xs text-slate-300">Papan Bagan Resmi</p>
            </div>
            <button
              type="button"
              onClick={() => setPhotoZoomOpen(false)}
              aria-label="Tutup pratinjau bagan"
              className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="flex-1 overflow-auto flex items-center justify-center">
            <img
              src={ORG_CHART_PHOTO_URL}
              alt="Struktur Organisasi Dinas Perhubungan Provinsi Banten Tahun 2025"
              className="max-w-full max-h-full object-contain rounded-xl shadow-2xl"
            />
          </div>
        </div>
      )}
    </div>
  );
}
