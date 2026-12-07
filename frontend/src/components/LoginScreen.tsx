import React, { useEffect, useState } from 'react';
import {
  loginUser,
  getUserProfile,
} from '../services/authService';
import type { AuthUser, ScreenType, TransitionType, UserRole } from '../types/index';

interface LoginScreenProps {
  navigate: (to: ScreenType, transition?: TransitionType) => void;
  setUser: (u: AuthUser) => void;
  onAuthSuccess?: (u: AuthUser) => void;
  authNotice?: string | null;
  defaultRole?: UserRole;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  navigate,
  setUser,
  onAuthSuccess,
  authNotice,
  defaultRole = 'user',
}) => {
  // State formulir login
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedRole, setSelectedRole] = useState<UserRole>(defaultRole);

  useEffect(() => {
    setSelectedRole(defaultRole);
  }, [defaultRole]);

  // State tampilan password
  const [showPassword, setShowPassword] = useState(false);

  // State tambahan
  const [rememberMe, setRememberMe] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [resetMessage, setResetMessage] = useState<string | null>(null);

  // Role dan identitas berasal dari profil database, bukan dari pilihan tombol.
  const completeLogin = (userData: AuthUser) => {
    if (onAuthSuccess) {
      onAuthSuccess(userData);
    } else {
      setUser(userData);
      navigate(
        userData.role === 'admin' ? 'admin-dashboard' : 'kalkulator-diketahui',
        'push'
      );
    }
  };

  // Fungsi utama login
  const handleSubmit = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    setErrorMessage(null);
    setResetMessage(null);

    const cleanEmail = email.trim();

    // Validasi input
    if (!cleanEmail || !password) {
      setErrorMessage(
        'Mohon isi email dan kata sandi terlebih dahulu.'
      );
      return;
    }

    setIsSubmitting(true);

    try {
      // 1. Kirim email dan password ke Django
      // Django akan memeriksa akun di database MySQL.
      await loginUser({
        email: cleanEmail,
        password: password,
      });

      // 2. Ambil profil aktual dari database melalui token JWT.
      // Sesuaikan tipe ini dengan bentuk response endpoint profil Django.
      const user = (await getUserProfile()) as {
        full_name: string;
        email: string;
        role: UserRole;
      };

      // 3. Pastikan role pilihan cocok dengan role yang tersimpan di database.
      if (user.role !== 'user' && user.role !== 'admin') {
        setErrorMessage('Role akun tidak valid. Hubungi administrator.');
        return;
      }

      if (user.role !== selectedRole) {
        setErrorMessage(
          `Akun ini terdaftar sebagai ${user.role === 'admin' ? 'Admin' : 'Peneliti/Mahasiswa'}. Silakan pilih role yang sesuai.`
        );
        return;
      }

      // 4. Simpan identitas dan role yang sudah diverifikasi dari database.
      completeLogin({
        isLoggedIn: true,
        name: user.full_name,
        email: user.email,
        role: user.role,
      });

    } catch (error: unknown) {
      const responseData = (
        error as {
          response?: {
            data?: Record<string, unknown>;
          };
        }
      )?.response?.data;

      const status = (
        error as {
          response?: {
            status?: number;
          };
        }
      )?.response?.status;

      if (status === 401 || status === 400) {
        setErrorMessage(
          'Email atau kata sandi tidak sesuai.'
        );
      } else if (typeof responseData?.detail === 'string') {
        setErrorMessage(String(responseData.detail));
      } else {
        setErrorMessage(
          'Login gagal. Periksa koneksi ke server Django dan coba kembali.'
        );
      }

    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full bg-[#f6f9ff] text-[#0f1d28] min-h-screen flex flex-col justify-between">
      <main className="w-full pt-16 flex-1 flex flex-col justify-center items-center px-4 md:px-8 py-10">
        <div className="flex flex-col w-full items-center justify-center my-auto py-2 relative">
          <div className="w-full max-w-[440px] bg-white border border-[#DDE3E8] rounded-[20px] shadow-sm p-8 transition-all duration-300 relative z-10">

            {/* Auth Required Notice */}
            {authNotice && (
              <div
                role="status"
                aria-live="polite"
                className="mb-5 p-3.5 rounded-xl bg-[#E3F2F1] border border-[#0B6E69]/25 flex items-start gap-2.5 text-left"
              >
                <span className="material-symbols-outlined text-[18px] text-[#0B6E69] shrink-0 mt-0.5">
                  lock
                </span>

                <div className="text-xs text-[#005450] leading-relaxed">
                  <span className="font-bold block mb-0.5">
                    Akses Toolkit Terbatas
                  </span>
                  <span>{authNotice}</span>
                </div>
              </div>
            )}

            {/* Header / Badge */}
            <div className="flex flex-col items-start mb-6">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#d4e3e2] text-[#005450] font-label-sm text-xs mb-3 font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-[#005450] animate-pulse"></span>
                Portal Mahasiswa &amp; Peneliti
              </div>

              <h1 className="font-headline-lg-mobile text-2xl text-[#0f1d28] tracking-tight font-extrabold text-left">
                Selamat datang di SurveiKit
              </h1>

              <p className="font-body-md text-xs sm:text-sm text-[#536161] mt-1 text-left">
                Masuk atau buat akun untuk mengakses Toolkit survei.
              </p>
            </div>

            {/* Segmented Control Tab Switcher */}
            <div
              aria-label="Mode Akun"
              className="w-full p-1 bg-[#ecf4ff] rounded-xl flex items-center justify-between border border-[#DDE3E8]/50"
              role="tablist"
            >
              <button
                type="button"
                role="tab"
                aria-selected="true"
                id="tab-login"
                className="flex-1 py-2 text-center rounded-lg font-label-md text-xs sm:text-sm transition-all duration-200 bg-white text-[#005450] shadow-sm font-bold flex items-center justify-center gap-1.5 cursor-default"
              >
                <span className="material-symbols-outlined text-[16px]">
                  lock
                </span>
                Masuk
              </button>

              <button
                type="button"
                role="tab"
                aria-selected="false"
                id="tab-register"
                onClick={() => navigate('register', 'none')}
                className="flex-1 py-2 text-center rounded-lg font-label-md text-xs sm:text-sm transition-all duration-200 text-[#536161] hover:text-[#0f1d28] flex items-center justify-center gap-1.5 cursor-pointer font-medium"
              >
                <span className="material-symbols-outlined text-[16px]">
                  person_add
                </span>
                Daftar
              </button>
            </div>

            {/* Error Message */}
            {errorMessage && (
              <div
                role="alert"
                className="mt-4 p-3 rounded-xl bg-[#FCEBE3] border border-[#8A3B12]/25 text-xs text-[#8A3B12] flex items-start gap-2"
              >
                <span className="material-symbols-outlined text-[16px] shrink-0 mt-0.5">
                  error
                </span>
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Reset Message */}
            {resetMessage && (
              <div
                role="status"
                className="mt-4 p-3 rounded-xl bg-[#E3F2F1] border border-[#0B6E69]/25 text-xs text-[#005450] flex items-start gap-2"
              >
                <span className="material-symbols-outlined text-[16px] shrink-0 mt-0.5">
                  mark_email_read
                </span>
                <span>{resetMessage}</span>
              </div>
            )}

            {/* Login Form */}
            <form
              className="mt-6 flex flex-col gap-4"
              id="auth-form"
              onSubmit={handleSubmit}
            >
              {/* Role pilihan hanya untuk mencocokkan jenis akun.
                  Hak akses tetap ditentukan oleh role dari database. */}
              <div className="flex flex-col gap-1.5">
                <span className="font-label-md text-xs sm:text-sm text-[#0f1d28] font-bold">
                  Masuk sebagai
                </span>
                <div className="grid grid-cols-2 gap-2" role="group" aria-label="Pilih peran akun">
                  <button
                    type="button"
                    aria-pressed={selectedRole === 'user'}
                    onClick={() => setSelectedRole('user')}
                    className={`min-h-[44px] px-3 py-2 rounded-[10px] border text-xs sm:text-sm font-semibold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      selectedRole === 'user'
                        ? 'bg-[#E3F2F1] border-[#0B6E69] text-[#005450]'
                        : 'bg-white border-[#DDE3E8] text-[#536161] hover:bg-[#F4F6F8]'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[16px]">school</span>
                    <span>Peneliti / Mhs</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={selectedRole === 'admin'}
                    onClick={() => setSelectedRole('admin')}
                    className={`min-h-[44px] px-3 py-2 rounded-[10px] border text-xs sm:text-sm font-semibold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      selectedRole === 'admin'
                        ? 'bg-[#E3F2F1] border-[#0B6E69] text-[#005450]'
                        : 'bg-white border-[#DDE3E8] text-[#536161] hover:bg-[#F4F6F8]'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[16px]">admin_panel_settings</span>
                    <span>Admin</span>
                  </button>
                </div>
              </div>

              {/* Email Field */}
              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between items-center">
                  <label
                    className="font-label-md text-xs sm:text-sm text-[#0f1d28] font-bold"
                    htmlFor="email"
                  >
                    Email
                  </label>

                  <span className="font-code-sm text-xs text-[#536161]">
                    Institusi / Pribadi
                  </span>
                </div>

                <div className="relative flex items-center">
                  <input
                    id="email"
                    name="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errorMessage) setErrorMessage(null);
                    }}
                    placeholder="nama@email.com"
                    className="w-full h-11 px-3.5 bg-white text-[#0f1d28] rounded-[10px] font-body-md text-sm border border-[#DDE3E8] placeholder:text-[#6e7978] shadow-sm transition-all outline-none focus:border-[#005450] focus:ring-2 focus:ring-[#005450]/15"
                  />
                </div>
              </div>

              {/* Password Field */}
              <div className="flex flex-col gap-1.5">
                <label
                  className="font-label-md text-xs sm:text-sm text-[#0f1d28] font-bold"
                  htmlFor="password"
                >
                  Kata sandi
                </label>

                <div className="relative flex items-center">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errorMessage) setErrorMessage(null);
                    }}
                    placeholder="Masukkan kata sandi"
                    className="w-full h-11 pl-3.5 pr-10 bg-white text-[#0f1d28] rounded-[10px] font-body-md text-sm border border-[#DDE3E8] placeholder:text-[#6e7978] shadow-sm transition-all outline-none focus:border-[#005450] focus:ring-2 focus:ring-[#005450]/15"
                  />

                  <button
                    type="button"
                    aria-label="Lihat kata sandi"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 text-[#536161] hover:text-[#0f1d28] flex items-center justify-center p-1 transition-colors cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      {showPassword ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Remember me + Forgot password */}
              <div
                className="flex justify-between items-center text-xs font-body-sm pt-0.5"
                id="row-remember"
              >
                <label className="flex items-center gap-2 cursor-pointer select-none text-[#0f1d28]">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded text-[#0b6e69] focus:ring-[#0b6e69]/30 accent-[#0b6e69] cursor-pointer"
                  />

                  <span className="font-body-md text-xs sm:text-sm text-[#0f1d28]">
                    Ingat saya
                  </span>
                </label>

                <button
                  type="button"
                  onClick={() => {
                    setErrorMessage(null);
                    setResetMessage(
                      'Fitur pengaturan ulang kata sandi belum diaktifkan. Silakan hubungi administrator.'
                    );
                  }}
                  className="text-[#005450] hover:text-[#0b6e69] font-label-md text-xs sm:text-sm transition-colors font-semibold cursor-pointer"
                >
                  Lupa kata sandi?
                </button>
              </div>

              {/* Submit Button */}
              <button
                id="submit-btn"
                type="submit"
                disabled={isSubmitting}
                className="w-full h-11 mt-2 bg-[#0b6e69] hover:bg-[#005450] text-white font-label-md text-sm font-bold rounded-[10px] shadow-sm transition-all active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isSubmitting ? (
                  <>
                    <span className="material-symbols-outlined text-[18px] animate-spin">
                      refresh
                    </span>
                    <span>Memproses...</span>
                  </>
                ) : (
                  <>
                    <span>Masuk</span>
                    <span className="material-symbols-outlined text-[18px]">
                      arrow_forward
                    </span>
                  </>
                )}
              </button>
            </form>

            {/* Visual Methodology Note */}
            <div className="mt-4 p-3 bg-[#ecf4ff] rounded-xl flex items-center gap-2.5 border border-[#DDE3E8]/50">
              <div className="w-6 h-6 rounded-md bg-[#d4e3e2] flex items-center justify-center shrink-0 text-[#005450]">
                <span className="material-symbols-outlined text-[16px]">
                  school
                </span>
              </div>

              <p className="font-body-sm text-xs text-[#536161] truncate">
                Tersambung ke kalkulator Slovin &amp; Lemeshow
              </p>
            </div>

            {/* Divider */}
            <div className="relative my-6 flex items-center justify-center">
              <div className="w-full h-[1px] bg-[#DDE3E8]"></div>

              <span className="absolute px-3 bg-white font-body-sm text-xs text-[#536161] uppercase tracking-wider">
                atau
              </span>
            </div>

            {/* Google Login Button */}
            <button
              type="button"
              onClick={() => {
                setErrorMessage(null);
                setResetMessage(
                  'Login dengan Google belum diaktifkan. Silakan masuk menggunakan email dan kata sandi.'
                );
              }}
              className="w-full h-11 bg-white hover:bg-[#ecf4ff] text-[#0f1d28] font-label-md text-xs sm:text-sm font-medium rounded-[10px] border border-[#DDE3E8] shadow-sm transition-all flex items-center justify-center gap-3 cursor-pointer"
            >
              <svg
                aria-hidden="true"
                className="w-4 h-4"
                viewBox="0 0 24 24"
              >
                <path
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                  fill="#4285F4"
                />
                <path
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"
                  fill="#34A853"
                />
                <path
                  d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
                  fill="#FBBC05"
                />
                <path
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
                  fill="#EA4335"
                />
              </svg>

              <span>Lanjutkan dengan Google</span>
            </button>

            {/* Bottom Footer Note */}
            <span className="font-body-sm text-xs text-[#536161] mt-6 block text-center opacity-80">
              [Teks persetujuan syarat dan ketentuan menyusul]
            </span>
          </div>

          {/* Academic Coordinates */}
          <div className="hidden md:flex items-center gap-6 mt-6 opacity-70">
            <div className="flex items-center gap-1.5 font-code-sm text-xs text-[#536161]">
              <span className="material-symbols-outlined text-[14px] text-[#005450]">
                calculate
              </span>
              <span>Formula Validasi Akurasi 95%</span>
            </div>

            <div className="w-1 h-1 rounded-full bg-[#536161]"></div>

            <div className="flex items-center gap-1.5 font-code-sm text-xs text-[#536161]">
              <span className="material-symbols-outlined text-[14px] text-[#005450]">
                verified_user
              </span>
              <span>Enkripsi Riset Terlindungi</span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
