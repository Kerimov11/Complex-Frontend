import { Link } from 'react-router-dom'
import LanguageSwitcher from '../../../components/LanguageSwitcher'
import { setSnowfallEnabled } from '../../../components/Snowfall'
import IdentityVerificationFields from '../../../components/booking/IdentityVerificationFields'

/** «Profil» tabı: şəxsi məlumatlar, şifrə, şəxsiyyət təsdiqi və görünüş ayarları. */
export default function ProfileTab({
  confirmPassword,
  currentPassword,
  dateOfBirth,
  displayAge,
  displayDob,
  docBusy,
  docError,
  docNumber,
  docSuccess,
  email,
  finCode,
  firstName,
  handleIdentitySubmit,
  handlePasswordSubmit,
  handleProfileSubmit,
  handleSnowToggle,
  identityPhotoData,
  isStaff,
  lastName,
  logout,
  newPassword,
  passwordBusy,
  passwordError,
  passwordSuccess,
  phoneNumber,
  profile,
  profileBusy,
  profileError,
  profileSuccess,
  setConfirmPassword,
  setCurrentPassword,
  setDateOfBirth,
  setDocNumber,
  setEmail,
  setFinCode,
  setFirstName,
  setIdentityPhotoData,
  setLastName,
  setNewPassword,
  setPhoneNumber,
  setShowPasswords,
  setSnowEnabled,
  showPasswords,
  snowEnabled,
  user,
}) {
  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-12">
      {/* Sol Sütun: Şəxsi Məlumatlar və Şifrə (7 sütun) */}
      <div className="min-w-0 space-y-6 lg:col-span-7">
        {/* 1. Şəxsi Məlumatlar Forması */}
        <form
          onSubmit={handleProfileSubmit}
          className="glass rounded-2xl border border-white/10 p-4 sm:p-7"
        >
          <div className="border-b border-white/10 pb-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-ice-300">
              Profil Məlumatları
            </div>
            <h3 className="mt-0.5 font-display text-lg font-bold text-white">
              Şəxsi məlumatların redaktəsi
            </h3>
          </div>

          {profileError && (
            <div className="mt-4 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-xs text-red-100">
              {profileError}
            </div>
          )}
          {profileSuccess && (
            <div className="mt-4 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-100">
              {profileSuccess}
            </div>
          )}

          <div className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-frost/75">
                  Ad *
                </label>
                <input
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Adınızı daxil edin"
                  className="input-ice w-full"
                  required
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-frost/75">
                  Soyad *
                </label>
                <input
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Soyadınızı daxil edin"
                  className="input-ice w-full"
                  required
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-frost/75">
                  E-poçt ünvanı
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="adiniz@example.com"
                  className="input-ice w-full"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-frost/75">
                  Mobil nömrə
                </label>
                <input
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="+994 50 123 45 67"
                  className="input-ice w-full"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-frost/75">
                Doğum tarixi (18+ bilet satışı üçün tələb olunur)
              </label>
              <input
                type="date"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                max={new Date().toISOString().slice(0, 10)}
                disabled={Boolean(profile?.dateOfBirth)}
                className="input-ice w-full [color-scheme:dark] disabled:cursor-not-allowed disabled:opacity-60"
              />
              <p className="mt-1 text-[11px] text-frost/50">
                {profile?.dateOfBirth
                  ? 'Doğum tarixi bir dəfə qeyd olunur və sonradan dəyişdirilə bilməz. Səhv varsa, administrasiya ilə əlaqə saxlayın.'
                  : 'Doğum tarixi bilet alarkən yaş kateqoriyasının və endirimlərin müəyyənləşdirilməsi üçün istifadə olunur.'}
              </p>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-end border-t border-white/10 pt-4">
            <button
              type="submit"
              disabled={profileBusy}
              className="btn-primary !px-6 !py-2.5 text-xs disabled:opacity-60"
            >
              {profileBusy ? 'Yadda saxlanılır...' : 'Məlumatları saxla'}
            </button>
          </div>
        </form>

        {/* 2. Şifrə Dəyişdirmə Forması */}
        <form
          onSubmit={handlePasswordSubmit}
          className="glass rounded-2xl border border-white/10 p-4 sm:p-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-ice-300">
                Təhlükəsizlik
              </div>
              <h3 className="mt-0.5 font-display text-lg font-bold text-white">
                Şifrənin dəyişdirilməsi
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setShowPasswords(!showPasswords)}
              className="text-xs font-semibold text-ice-300 hover:text-white"
            >
              {showPasswords ? 'Şifrələri gizlət' : 'Şifrələri göstər'}
            </button>
          </div>

          {passwordError && (
            <div className="mt-4 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-xs text-red-100">
              {passwordError}
            </div>
          )}
          {passwordSuccess && (
            <div className="mt-4 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-100">
              {passwordSuccess}
            </div>
          )}

          <div className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-frost/75">
                Cari şifrə
              </label>
              <input
                type={showPasswords ? 'text' : 'password'}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Hazırkı şifrənizi daxil edin"
                autoComplete="current-password"
                className="input-ice w-full"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-frost/75">
                  Yeni şifrə
                </label>
                <input
                  type={showPasswords ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Ən azı 6 simvol"
                  autoComplete="new-password"
                  className="input-ice w-full"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-frost/75">
                  Yeni şifrənin təkrarı
                </label>
                <input
                  type={showPasswords ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Yeni şifrəni təkrar yazın"
                  autoComplete="new-password"
                  className="input-ice w-full"
                />
              </div>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-end border-t border-white/10 pt-4">
            <button
              type="submit"
              disabled={passwordBusy}
              className="btn-primary !px-6 !py-2.5 text-xs disabled:opacity-60"
            >
              {passwordBusy ? 'Yenilənir...' : 'Şifrəni yenilə'}
            </button>
          </div>
        </form>
      </div>

      {/* Sağ Sütun: Görünüş, Təsdiqlər və Sürətli Keçidlər (5 sütun) */}
      <div className="min-w-0 space-y-6 lg:col-span-5">
        {/* 1. Görünüş və Qar Animasiyası Kartı */}
        <div className="glass rounded-2xl border border-white/10 p-4 sm:p-6">
          <div className="border-b border-white/10 pb-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-ice-300">
              Görünüş və Effektlər
            </div>
            <h3 className="mt-0.5 font-display text-lg font-bold text-white">
              Sayt tənzimləmələri
            </h3>
          </div>

          {/* Dil seçimi */}
          <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="font-semibold text-white">Sayt dili</span>
              <span className="text-[11px] text-frost/60" data-no-translate="true">AZ / EN / RU</span>
            </div>
            <LanguageSwitcher full />
          </div>

          <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-white">
                    Qar animasiyası
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      snowEnabled
                        ? 'bg-ice-400/20 text-ice-200'
                        : 'bg-white/10 text-frost/55'
                    }`}
                  >
                    {snowEnabled ? 'Açıq' : 'Bağlı'}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-frost/60">
                  Sayt boyu arxa planda yağan qar dənəcikləri effektini
                  istədiyiniz vaxt aça və ya bağlaya bilərsiniz.
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={snowEnabled}
                onClick={handleSnowToggle}
                className={`relative inline-flex h-7 w-14 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-200 ${
                  snowEnabled
                    ? 'border-ice-300/50 bg-ice-400/35'
                    : 'border-white/15 bg-white/10'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full transition-transform duration-200 ${
                    snowEnabled
                      ? 'translate-x-7 bg-ice-200 shadow-md'
                      : 'translate-x-1 bg-frost/60'
                  }`}
                />
              </button>
            </div>

            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setSnowEnabled(true)
                  setSnowfallEnabled(true)
                }}
                className={`flex-1 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                  snowEnabled
                    ? 'border-ice-300/40 bg-ice-400/15 text-ice-100'
                    : 'border-white/10 bg-white/[0.02] text-frost/60 hover:text-white'
                }`}
              >
                Qar effektini aç
              </button>
              <button
                type="button"
                onClick={() => {
                  setSnowEnabled(false)
                  setSnowfallEnabled(false)
                }}
                className={`flex-1 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                  !snowEnabled
                    ? 'border-amber-300/40 bg-amber-400/15 text-amber-100'
                    : 'border-white/10 bg-white/[0.02] text-frost/60 hover:text-white'
                }`}
              >
                Qar effektini bağla
              </button>
            </div>
          </div>
        </div>

        {/* 2. Təsdiq və Təhlükəsizlik Statusu Kartı (yalnız müştəri hesabı üçün) */}
        {!isStaff && (
          <div className="glass rounded-2xl border border-white/10 p-4 sm:p-6">
            <div className="border-b border-white/10 pb-4">
              <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                Doğrulama və Qaydalar
              </div>
              <h3 className="mt-0.5 font-display text-lg font-bold text-white">
                Hesab təsdiq statusu
              </h3>
            </div>

            <div className="mt-4 space-y-3">
              {/* Yaş təsdiqi */}
              <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-3 sm:px-4">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white">
                    Doğum tarixi və yaş təsdiqi
                  </div>
                  <div className="mt-0.5 text-[11px] text-frost/60">
                    {profile?.ageVerified
                      ? `${displayDob} (${displayAge || '—'})`
                      : 'Doğum tarixi hələ daxil edilməyib'}
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                    profile?.ageVerified
                      ? 'border-emerald-300/30 bg-emerald-400/10 text-emerald-200'
                      : 'border-amber-300/30 bg-amber-400/10 text-amber-200'
                  }`}
                >
                  {profile?.ageVerified ? 'Təsdiqlənib' : 'Gözləyir'}
                </span>
              </div>

              {/* Şəxsiyyət vəsiqəsi */}
              <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-3 sm:px-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white">
                      Şəxsiyyət vəsiqəsi
                    </div>
                    <div className="mt-0.5 break-words text-[11px] text-frost/60">
                      {profile?.identityConfirmed
                        ? `Təsdiqlənib (••••${profile.identityDocumentLast4 || ''}${user?.finCode ? ` · FİN: ${user.finCode}` : ''})`
                        : 'Onlayn bilet alışı üçün vəsiqə təsdiqi'}
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                      profile?.identityConfirmed
                        ? 'border-emerald-300/30 bg-emerald-400/10 text-emerald-200'
                        : 'border-white/15 bg-white/5 text-frost/60'
                    }`}
                  >
                    {profile?.identityConfirmed ? 'Təsdiqlənib' : 'Təsdiqlənməyib'}
                  </span>
                </div>

                {(!profile?.identityConfirmed || user?.identityReviewStatus === 'REJECTED') && profile?.isAdult && (
                  <form onSubmit={handleIdentitySubmit} className="mt-3 space-y-3 border-t border-white/10 pt-3">
                    {docError && (
                      <div className="text-[11px] font-semibold text-red-300">{docError}</div>
                    )}
                    {docSuccess && (
                      <div className="text-[11px] font-semibold text-emerald-300">{docSuccess}</div>
                    )}
                    <IdentityVerificationFields
                      documentNumber={docNumber}
                      onDocumentNumberChange={setDocNumber}
                      finCode={finCode}
                      onFinCodeChange={setFinCode}
                      photoData={identityPhotoData}
                      onPhotoDataChange={setIdentityPhotoData}
                      confirmed
                      onConfirmedChange={() => {}}
                      showCheckbox={false}
                      rejectionReason={user?.identityRejectionReason || ''}
                    />
                    <button
                      type="submit"
                      disabled={docBusy}
                      className="btn-primary w-full py-2 text-xs font-bold"
                    >
                      {docBusy ? 'Göndərilir…' : 'Təsdiqə göndər'}
                    </button>
                  </form>
                )}
              </div>

              {/* Arena qaydaları */}
              <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-3 sm:px-4">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white">
                    Arena təhlükəsizlik qaydaları
                  </div>
                  <div className="mt-0.5 text-[11px] text-frost/60">
                    {profile?.acceptedObligationsCount
                      ? `${profile.acceptedObligationsCount} öhdəlik qəbul edilib`
                      : 'Qaydalarla tanış olub təsdiqləyə bilərsiniz'}
                  </div>
                </div>
                <Link
                  to="/qaydalar"
                  className="shrink-0 whitespace-nowrap rounded-lg border border-ice-300/30 bg-ice-400/10 px-2.5 py-1 text-[11px] font-bold text-ice-200 transition hover:bg-ice-400/20"
                >
                  Qaydalara bax
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* 3. Sürətli Keçidlər və Hesabdan Çıxış (yalnız müştəri hesabı üçün) */}
        {!isStaff && (
          <div className="glass rounded-2xl border border-white/10 p-4 sm:p-6">
            <div className="text-[11px] font-bold uppercase tracking-wider text-frost/55">
              Sürətli əməliyyatlar
            </div>
            <div className="mt-3 grid grid-cols-1 gap-2.5 min-[400px]:grid-cols-2">
              <Link
                to="/biletlerim"
                className="rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-3 text-xs font-semibold text-white transition hover:border-ice-300/40 hover:bg-white/[0.06]"
              >
                🎫 Biletlərimə keç
              </Link>
              <Link
                to="/bilet"
                className="rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-3 text-xs font-semibold text-white transition hover:border-ice-300/40 hover:bg-white/[0.06]"
              >
                ⛸️ Yeni bilet al
              </Link>
              <Link
                to="/canli"
                className="rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-3 text-xs font-semibold text-white transition hover:border-ice-300/40 hover:bg-white/[0.06]"
              >
                📡 Canlı buz statusu
              </Link>
              <button
                type="button"
                onClick={logout}
                className="rounded-xl border border-red-400/25 bg-red-500/10 px-3.5 py-3 text-left text-xs font-semibold text-red-200 transition hover:bg-red-500/20"
              >
                🚪 Hesabdan çıxış
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
