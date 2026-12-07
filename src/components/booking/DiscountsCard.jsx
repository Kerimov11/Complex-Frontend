import ParticipantPhotoSlot from './ParticipantPhotoSlot'

const BENEFITS = [
  {
    key: 'student',
    title: 'Tələbə',
    desc: 'Həftəiçi 1 saatlıq biletə 20%',
  },
  {
    key: 'family',
    title: 'Ailə',
    desc: '2+ nəfər olduqda 1 nəfər pulsuz',
  },
  {
    key: 'push30',
    title: 'PUSH30',
    desc: 'Premium paket — 1 saatlıq 1 pulsuz giriş',
  },
  {
    key: 'qazi',
    title: 'Qazi',
    desc: 'İlk giriş pulsuz, 2-ci giriş 50%',
  },
  {
    key: 'shaheed',
    title: 'Şəhid ailəsi',
    desc: 'Təsdiqlənmiş ailə üçün pulsuz giriş',
  },
]

/** Avtomatik endirimlər və sosial güzəşt seçimi (sənəd şəkilləri ilə). */
export default function DiscountsCard({
  benefits,
  discountHint,
  duration,
  effectiveShaheedCount,
  effectiveStudentCount,
  familyIdsPhotoData,
  identityPhotoData,
  participantPhotos,
  people,
  price,
  push30Phone,
  push30ScreenshotData,
  qaziDocumentPhotoData,
  qaziFullName,
  qaziVisits,
  qty,
  quoteError,
  setFamilyIdsPhotoData,
  setParticipantPhotos,
  setPush30Phone,
  setPush30ScreenshotData,
  setQaziDocumentPhotoData,
  setQaziFullName,
  setQaziVisits,
  setShaheedCount,
  setShaheedDocumentPhotoData,
  setShaheedVerified,
  setStudentCount,
  shaheedDocumentPhotoData,
  toggleBenefit,
  user,
}) {
  return (
    <div className="glass rounded-xl p-4 sm:p-8">
      <p className="font-display font-bold text-white">
        Endirimlər avtomatik tətbiq olunur
      </p>
      <p className="mt-1 text-xs leading-relaxed text-frost/55">
        Qrup (10+ nəfər) və 5+1 endirimləri seçim tələb etmir. Sistem
        eyni anda yalnız müştəri üçün ən sərfəli endirimi seçir.
      </p>

      <div className="mt-4 space-y-2 rounded-lg border border-white/10 bg-white/[0.03] p-4">
        <div className="flex items-center justify-between gap-3 text-sm">
          <span className="font-semibold text-white">5+1 kampaniyası</span>
          <span
            className={`text-right text-xs font-bold ${
              qty >= 6 ? 'text-emerald-300' : 'text-frost/50'
            }`}
          >
            {qty >= 6
              ? `${Math.floor(qty / 6)} nəfər pulsuz`
              : '6 nəfərdən başlayır'}
          </span>
        </div>
        <div className="flex items-center justify-between gap-3 text-sm">
          <span className="font-semibold text-white">Qrup endirimi</span>
          <span
            className={`text-right text-xs font-bold ${
              qty >= 10 && duration === 'hour'
                ? 'text-emerald-300'
                : 'text-frost/50'
            }`}
          >
            {qty >= 10 && duration === 'hour'
              ? `20% endirim (${qty} nəfər)`
              : qty >= 10
                ? 'Yalnız 1 saatlıq biletlərə'
                : '10 nəfərdən başlayır'}
          </span>
        </div>
        {price.applied && (
          <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-2 text-sm">
            <span className="font-semibold text-ice-200">
              {price.applied.label}
            </span>
            <span className="shrink-0 font-bold text-emerald-300">
              -{Math.round(Number(price.discountAmount) * 100) / 100} AZN
            </span>
          </div>
        )}
      </div>

      <p className="mt-5 font-display font-bold text-white">
        Sosial güzəşt hüququnuz var?
      </p>
      <p className="mt-1 text-xs text-frost/55">
        Eyni anda yalnız bir sosial güzəşt seçilə bilər. Təsdiq sənədləri
        girişdə tələb oluna bilər.
      </p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {BENEFITS.map((d) => (
          <label
            key={d.key}
            className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition-all ${
              benefits[d.key]
                ? 'border-ice-300/70 bg-ice-400/15'
                : 'border-white/10 bg-white/[0.03] hover:border-white/25'
            }`}
          >
            <input
              type="checkbox"
              checked={Boolean(benefits[d.key])}
              onChange={() => toggleBenefit(d.key)}
              className="mt-0.5 h-4 w-4 shrink-0 accent-ice-300"
            />
            <span className="min-w-0">
              <span className="block font-bold text-white">{d.title}</span>
              <span className="mt-1 block text-xs text-frost/60">
                {d.desc}
              </span>
            </span>
          </label>
        ))}
      </div>

      {benefits.shaheed && (
        <div className="mt-4 space-y-3 rounded-xl border border-ice-300/30 bg-ice-400/[0.08] p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-white">
                Şəhid ailəsi təsdiqi
              </p>
              <p className="mt-0.5 text-xs text-frost/70">
                Əvvəlcə şəhid ailəsi olduğunu təsdiq edən sənədin şəklini yükləyin. Bu endirimdə hər dəfə bütün iştirakçılar üçün şəxsiyyət vəsiqəsi ilə foto təsdiqi tələb olunur.
              </p>
            </div>
            {people.length > 1 && (
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-frost/80">
                  Neçə nəfər şəhid ailəsindəndir?
                </span>
                <select
                  value={effectiveShaheedCount}
                  onChange={(e) => setShaheedCount(Number(e.target.value))}
                  className="rounded-xl border border-white/15 bg-night-900 px-3 py-1.5 text-base font-bold text-white outline-none sm:text-sm"
                >
                  {Array.from({ length: people.length }, (_, idx) => idx + 1).map((n) => (
                    <option key={n} value={n} className="bg-night-900 text-white">
                      {n} nəfər
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
          <ParticipantPhotoSlot
            label="Şəhid ailəsi təsdiq sənədinin şəkli"
            value={shaheedDocumentPhotoData}
            onChange={(dataUrl) => {
              setShaheedDocumentPhotoData(dataUrl)
              setShaheedVerified(Boolean(dataUrl))
            }}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            {Array.from({ length: effectiveShaheedCount }, (_, idx) => {
              const isFirstUnverified = idx === 0 && !user?.identityConfirmed
              if (isFirstUnverified) {
                return (
                  <div
                    key={`shaheed-id-${idx}`}
                    className="rounded-xl border border-emerald-300/25 bg-emerald-400/10 p-3 text-xs text-emerald-100"
                  >
                    <p className="font-bold">
                      Şəhid ailəsi üzvü #1{people[idx]?.name ? ` — ${people[idx].name}` : ''}
                    </p>
                    <p className="mt-1 opacity-85">
                      {identityPhotoData
                        ? '✓ Sağdakı əsas şəxsiyyət təsdiqi fotosu istifadə olunacaq.'
                        : 'Sağ tərəfdəki əsas şəxsiyyət təsdiqi bölməsindən foto yükləyin.'}
                    </p>
                  </div>
                )
              }
              return (
                <ParticipantPhotoSlot
                  key={`shaheed-id-${idx}`}
                  label={`Şəxsiyyət vəsiqəsi ilə foto #${idx + 1}${people[idx]?.name ? ` — ${people[idx].name}` : ''}`}
                  value={participantPhotos[idx]?.identityPhotoData || ''}
                  onChange={(dataUrl) =>
                    setParticipantPhotos((prev) => ({
                      ...prev,
                      [idx]: { ...(prev[idx] || {}), identityPhotoData: dataUrl },
                    }))
                  }
                />
              )
            })}
          </div>
        </div>
      )}

      {benefits.qazi && (
        <div className="mt-4 space-y-3 rounded-xl border border-ice-300/30 bg-ice-400/[0.08] p-4">
          <div>
            <p className="text-sm font-bold text-white">
              Qazi endirimi təsdiqi (maksimum 2 dəfə)
            </p>
            <p className="mt-0.5 text-xs text-frost/70">
              Qazi sənədinin şəklini yükləyin və ad-soyadı daxil edin (bazada yoxlanılır).
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-frost/65">
                Ad və Soyad
              </label>
              <input
                type="text"
                value={qaziFullName}
                onChange={(e) => setQaziFullName(e.target.value)}
                placeholder="Məs: Elvin Məmmədov"
                className="w-full rounded-xl border border-white/15 bg-night-900/80 px-4 py-2.5 text-base text-white placeholder-frost/30 outline-none focus:border-ice-300/60 sm:text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-frost/65">
                Gəliş statusu
              </label>
              <select
                value={qaziVisits}
                onChange={(e) => setQaziVisits(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-night-900/80 px-3 py-2.5 text-base text-white outline-none sm:text-sm"
              >
                <option value="0" className="text-white bg-night-900">
                  İlk giriş (pulsuz)
                </option>
                <option value="1" className="text-white bg-night-900">
                  2-ci giriş (50% endirim)
                </option>
              </select>
            </div>
          </div>
          <ParticipantPhotoSlot
            label="Qazi sənədinin şəkli"
            value={qaziDocumentPhotoData}
            onChange={setQaziDocumentPhotoData}
          />
        </div>
      )}

      {benefits.student && (
        <div className="mt-4 space-y-3 rounded-xl border border-ice-300/30 bg-ice-400/[0.08] p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-white">
                Tələbə kartı ilə foto təsdiqi
              </p>
              <p className="mt-0.5 text-xs text-frost/70">
                Tələbə kartını görünür şəkildə sifətinizin yanına tutaraq foto çəkin və yükləyin.
              </p>
            </div>
            {people.length > 1 && (
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-frost/80">
                  Neçə nəfər tələbədir?
                </span>
                <select
                  value={effectiveStudentCount}
                  onChange={(e) => setStudentCount(Number(e.target.value))}
                  className="rounded-xl border border-white/15 bg-night-900 px-3 py-1.5 text-base font-bold text-white outline-none sm:text-sm"
                >
                  {Array.from({ length: people.length }, (_, idx) => idx + 1).map((n) => (
                    <option key={n} value={n} className="text-white bg-night-900">
                      {n} nəfər
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <ul className="list-disc space-y-1 pl-4 text-[11px] text-frost/65">
            <li>Şəkil aydın, işıqlı və bulanıqsız olsun</li>
            <li>Sifətdə heç bir aksesuar olmasın (eynək, papaq, maska, şarf və s.)</li>
            <li>Tələbə kartı üzün yanında aydın və oxunaqlı görünsün</li>
          </ul>

          <div className="grid gap-3 sm:grid-cols-2">
            {Array.from({ length: effectiveStudentCount }, (_, idx) => (
              <ParticipantPhotoSlot
                key={`student-${idx}`}
                label={`Tələbə #${idx + 1}${people[idx]?.name ? ` — ${people[idx].name}` : ''}`}
                value={participantPhotos[idx]?.studentCardPhotoData || ''}
                onChange={(dataUrl) =>
                  setParticipantPhotos((prev) => ({
                    ...prev,
                    [idx]: {
                      ...(prev[idx] || {}),
                      studentCardPhotoData: dataUrl,
                    },
                  }))
                }
              />
            ))}
          </div>
        </div>
      )}

      {benefits.family && (
        <div className="mt-4 space-y-3 rounded-xl border border-ice-300/30 bg-ice-400/[0.08] p-4">
          <div>
            <p className="text-sm font-bold text-white">
              Ailə endirimi — 3 şəxsiyyət vəsiqəsinin fotosu
            </p>
            <p className="mt-0.5 text-xs text-frost/70">
              2+ nəfər olduqda 1 nəfər pulsuzdur. Qayda olaraq 3 şəxsiyyət vəsiqəsini yan-yana qoyub aydın şəklini çəkin və yükləyin. Müraciət kassir təsdiqinə göndəriləcək.
            </p>
          </div>
          <ParticipantPhotoSlot
            label="3 şəxsiyyət vəsiqəsinin yan-yana şəkli"
            value={familyIdsPhotoData}
            onChange={setFamilyIdsPhotoData}
          />
        </div>
      )}

      {benefits.push30 && (
        <div className="mt-4 space-y-3 rounded-xl border border-amber-300/35 bg-amber-400/[0.08] p-4">
          <div className="rounded-lg border border-amber-300/35 bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-100">
            Diqqət: PUSH30 endirimi yalnız 1 gedişlikdir (tək səfərlikdir). Eyni telefon nömrəsi ilə təkrar istifadə etmək mümkün deyil.
          </div>
          <div>
            <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-frost/65">
              PUSH30-da qeydiyyatdan keçdiyiniz telefon nömrəsi
            </label>
            <input
              type="tel"
              value={push30Phone}
              onChange={(e) => setPush30Phone(e.target.value)}
              placeholder="+994 50 000 00 00"
              className="w-full rounded-xl border border-white/15 bg-night-900/80 px-4 py-2.5 text-sm text-white placeholder-frost/30 outline-none focus:border-ice-300/60"
            />
          </div>
          <ParticipantPhotoSlot
            label="PUSH30 Premium paket ekran şəkli (screenshot — paket və nömrə görünsün)"
            value={push30ScreenshotData}
            onChange={setPush30ScreenshotData}
          />
        </div>
      )}

      {discountHint && (
        <p className="mt-4 text-sm font-semibold text-amber-200">
          {discountHint}
        </p>
      )}

      {quoteError && (
        <p className="mt-4 text-xs font-semibold text-amber-200">
          Qiymət alınmadı; ehtiyat hesablama göstərilir:{' '}
          {quoteError}
        </p>
      )}
    </div>
  )
}
