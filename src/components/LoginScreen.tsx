import {
  Activity,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  ShieldCheck,
} from 'lucide-react';
import { useFirebaseAuth } from '../context/FirebaseAuthContext';

export function LoginScreen() {
  const { signInWithGoogle, signingIn, authError } = useFirebaseAuth();

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-50 via-white to-teal-50 flex flex-col lg:flex-row">
      {/* Left Brand & Clinical Overview Panel */}
      <div className="lg:w-7/12 bg-gradient-to-br from-sky-500 via-cyan-500 to-teal-500 text-white p-8 sm:p-12 lg:p-16 flex flex-col justify-between relative overflow-hidden">
        <svg
          className="absolute inset-0 w-full h-full opacity-15 pointer-events-none"
          aria-hidden="true"
        >
          <defs>
            <pattern
              id="clinical-grid"
              width="48"
              height="48"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 48 0 L 0 0 0 48"
                fill="none"
                stroke="currentColor"
                strokeWidth="1"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#clinical-grid)" />
        </svg>

        <div className="relative z-10">
          <div className="flex items-center gap-3.5 mb-10">
            <div className="w-12 h-12 rounded-2xl bg-white/20 border border-white/35 flex items-center justify-center shadow-sm">
              <Activity className="w-7 h-7 text-white" />
            </div>
            <div>
              <p className="text-sm font-semibold text-white/90">
                โรงพยาบาลราชธานีหนองแค
              </p>
              <p className="text-lg font-bold tracking-tight text-white">
                แผนกผู้ป่วยวิกฤต (ICU)
              </p>
            </div>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold leading-snug text-white max-w-xl mb-5">
            ระบบบริหารจัดการตัวชี้วัดคุณภาพทางการพยาบาล
          </h1>
          <p className="text-base sm:text-lg text-white/95 max-w-xl leading-relaxed mb-10">
            บันทึก วิเคราะห์ และติดตามตัวชี้วัดคุณภาพแผนกผู้ป่วยวิกฤตครบทั้ง 14
            ตัวชี้วัด แยกตามสิทธิ์การรักษา ประกันสังคม เงินสด และ UCEP
            พร้อมระบบติดตามแนวทางการแก้ไขเมื่อไม่ผ่านเกณฑ์เป้าหมาย
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-2xl">
            <div className="bg-white/15 border border-white/30 rounded-2xl p-5 backdrop-blur-[2px]">
              <ClipboardCheck className="w-6 h-6 text-amber-200 mb-3" />
              <p className="text-3xl font-bold font-mono tabular-nums text-white">
                14
              </p>
              <p className="text-sm text-white/95 font-medium mt-1">
                ตัวชี้วัดคุณภาพหลัก ICU
              </p>
            </div>
            <div className="bg-white/15 border border-white/30 rounded-2xl p-5 backdrop-blur-[2px]">
              <ShieldCheck className="w-6 h-6 text-lime-200 mb-3" />
              <p className="text-3xl font-bold font-mono tabular-nums text-white">
                3
              </p>
              <p className="text-sm text-white/95 font-medium mt-1">
                ประกันสังคม · เงินสด · UCEP
              </p>
            </div>
            <div className="bg-white/15 border border-white/30 rounded-2xl p-5 backdrop-blur-[2px]">
              <BarChart3 className="w-6 h-6 text-yellow-200 mb-3" />
              <p className="text-3xl font-bold font-mono tabular-nums text-white">
                12 เดือน
              </p>
              <p className="text-sm text-white/95 font-medium mt-1">
                แดชบอร์ดรายเดือนและรายปี
              </p>
            </div>
          </div>
        </div>

        <div className="relative z-10 mt-12 pt-6 border-t border-white/25 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-white/95 font-medium">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-lime-200 shrink-0" />
            บังคับลงรายละเอียดและแนวทางแก้ไขอัตโนมัติเมื่อไม่ผ่านเกณฑ์
          </span>
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-lime-200 shrink-0" />
            จัดเก็บข้อมูลบนคลาวด์อย่างปลอดภัย
          </span>
        </div>
      </div>

      {/* Right Sign-In Panel */}
      <div className="lg:w-5/12 flex items-center justify-center p-8 sm:p-12 bg-white">
        <div className="w-full max-w-md">
          <p className="text-sm font-bold text-sky-600 mb-2">
            เข้าสู่ระบบผู้ปฏิบัติงาน
          </p>
          <h2 className="text-3xl font-bold text-slate-900 mb-3">
            ยินดีต้อนรับสู่ระบบตัวชี้วัด ICU
          </h2>
          <p className="text-base text-slate-600 leading-relaxed mb-8">
            ลงชื่อเข้าใช้ด้วยบัญชี Google ของท่านเพื่อบันทึกข้อมูลตัวชี้วัดประจำเดือน
            ตรวจสอบแดชบอร์ด และติดตามแนวทางการแก้ไขของแผนกผู้ป่วยวิกฤต
          </p>

          {authError && (
            <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm font-medium text-rose-700">
              {authError}
            </div>
          )}

          <button
            type="button"
            onClick={signInWithGoogle}
            disabled={signingIn}
            className="w-full flex items-center justify-center gap-3 px-6 py-4 rounded-2xl bg-gradient-to-r from-sky-500 to-teal-500 hover:from-sky-600 hover:to-teal-600 text-white font-bold text-base transition-all shadow-md shadow-sky-500/20 disabled:opacity-60 cursor-pointer"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#FFFFFF"
                d="M21.35 11.1h-9.18v2.98h5.27c-.23 1.48-1.69 4.35-5.27 4.35-3.17 0-5.76-2.62-5.76-5.85s2.59-5.85 5.76-5.85c1.81 0 3.02.77 3.71 1.43l2.53-2.44C16.79 4.21 14.69 3.3 12.17 3.3 7.21 3.3 3.2 7.31 3.2 12.28s4.01 8.98 8.97 8.98c5.18 0 8.61-3.64 8.61-8.77 0-.59-.06-1.04-.14-1.39z"
              />
            </svg>
            <span>
              {signingIn ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบด้วย Google'}
            </span>
          </button>

          <div className="mt-8 pt-6 border-t border-slate-200 space-y-2 text-sm text-slate-600 leading-relaxed">
            <p className="font-bold text-slate-800">
              แผนกผู้ป่วยวิกฤต โรงพยาบาลราชธานีหนองแค
            </p>
            <p>
              ระบบรองรับการบันทึกตัวชี้วัดทั้ง 14 ข้อ แยกตามสิทธิ์ ประกันสังคม,
              เงินสด และ UCEP พร้อมการคำนวณอัตราร้อยละและต่อ 1,000 วันนอนอัตโนมัติ
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
