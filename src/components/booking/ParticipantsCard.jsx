/** 1-ci addımın iştirakçılar kartı: müddət, say, ad/yaş və konki ölçüsü. */
export default function ParticipantsCard({
  ageValid,
  agree,
  duration,
  loadSkates,
  people,
  qty,
  sessions,
  sessionsError,
  sessionsLoading,
  setAgree,
  setDuration,
  setPerson,
  setQty,
  setSessionsReload,
  skatesError,
  skatesLoading,
  skatesReady,
  skatesSorted,
}) {
  return (
    <div className="glass rounded-xl p-4 sm:p-8">
      <div className="mb-6">
        <p className="font-display font-bold text-white">
          Vaxt və müddət
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-white/15 bg-white/[0.04] p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-frost/50">
              Müddət
            </p>
            <div className="mt-2 flex gap-2">
              {[
                { k: 'half', label: 'Yarım saat' },
                { k: 'hour', label: '1 saat' },
              ].map((d) => (
                <button
                  key={d.k}
                  type="button"
                  onClick={() => setDuration(d.k)}
                  className={`flex-1 rounded-xl px-3 py-2.5 text-sm font-bold transition-all ${
                    duration === d.k
                      ? 'bg-ice-400 text-night-950'
                      : 'bg-white/[0.06] text-frost/70 hover:text-white'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-white/15 bg-white/[0.04] p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-frost/50">
              Nəfər sayı
            </p>
            <div className="mt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setQty((v) => Math.max(1, (Number(v) || 1) - 1))}
                className="grid h-10 w-10 place-items-center rounded-xl bg-white/[0.06] font-bold text-white hover:bg-white/10"
              >
                -
              </button>
              <input
                type="number"
                min="1"
                max="50"
                value={qty}
                onKeyDown={(e) => {
                  if (['-', '+', 'e', 'E', '.'].includes(e.key)) {
                    e.preventDefault()
                  }
                }}
                onChange={(e) => {
                  const digitsOnly = e.target.value.replace(/\D/g, '')
                  const val = parseInt(digitsOnly, 10)
                  setQty(!digitsOnly || isNaN(val) || val < 1 ? 1 : Math.min(50, val))
                }}
                className="w-16 rounded-lg bg-white/[0.06] py-1 text-center font-display text-2xl font-bold text-white outline-none focus:ring-1 focus:ring-ice-300"
              />
              <button
                type="button"
                onClick={() => setQty((v) => Math.min(50, (Number(v) || 1) + 1))}
                className="grid h-10 w-10 place-items-center rounded-xl bg-white/[0.06] font-bold text-white hover:bg-white/10"
              >
                +
              </button>
            </div>
          </div>
        </div>
      </div>

      {(sessionsError || (!sessionsLoading && sessions.length === 0)) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-300/30 bg-amber-400/10 px-4 py-3 text-xs">
          {sessionsError ? (
            <>
              <span className="font-semibold text-amber-200">
                {sessionsError}
              </span>
              <button
                type="button"
                onClick={() => setSessionsReload((v) => v + 1)}
                className="font-bold uppercase tracking-wider text-ice-200 transition-colors hover:text-white"
              >
                Yenidən cəhd et
              </button>
            </>
          ) : (
            <span className="font-semibold text-amber-200">
              Aktiv seans tapılmadı.
            </span>
          )}
        </div>
      )}

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/10 bg-white/[0.03] px-4 py-3 text-xs">
        {skatesLoading ? (
          <span className="text-frost/60">Konki stoku yüklənir…</span>
        ) : skatesError ? (
          <>
            <span className="font-semibold text-amber-200">
              Konki stoku əlçatmazdır: {skatesError}
            </span>
            <button
              type="button"
              onClick={loadSkates}
              className="font-bold uppercase tracking-wider text-ice-200 transition-colors hover:text-white"
            >
              Yenidən cəhd et
            </button>
          </>
        ) : (
          <span className="text-frost/65">
            Stok:{' '}
            <b className="text-white">
              {skatesSorted.filter(
                (s) => Number(s.availableQuantity) > 0
              ).length}{' '}
              ölçü
            </b>{' '}
            mövcuddur.
          </span>
        )}
      </div>

      <p className="font-display font-bold text-white">
        İştirakçılar ({qty} nəfər)
      </p>
      <p className="mt-1 text-xs text-frost/55">
        Yaş 4-dən aşağı olmamalıdır. Hər kəs üçün konki ölçüsünü
        (razmer) qeyd edin.
      </p>

      <div className="mt-4 space-y-3">
        {people.map((p, i) => (
          <div
            key={i}
            className="grid grid-cols-2 items-end gap-2.5 rounded-lg border border-white/10 bg-white/[0.03] p-3 sm:grid-cols-[auto_1fr_110px_130px] sm:gap-3 sm:p-4"
          >
            <span className="hidden h-9 w-9 self-center place-items-center rounded-xl bg-ice-400/15 font-display text-sm font-bold text-ice-200 sm:grid">
              {i + 1}
            </span>
            <div className="col-span-2 min-w-0 sm:col-span-1">
              <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-frost/40">
                <span className="sm:hidden">{i + 1}. Ad və soyad</span>
                <span className="hidden sm:inline">Ad və soyad</span>
              </p>
              <input
                type="text"
                value={p.name}
                onChange={(e) => setPerson(i, { name: e.target.value })}
                placeholder="Ad və soyad yazın"
                className="w-full min-w-0 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-base text-white placeholder-frost/30 outline-none focus:border-ice-300/60 sm:px-3.5 sm:text-sm"
              />
            </div>
            <div className="min-w-0">
              <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-frost/40">
                Yaş*
              </p>
              <input
                type="number"
                value={p.age}
                min="4"
                max="100"
                onKeyDown={(e) => {
                  if (['-', '+', 'e', 'E', '.'].includes(e.key)) {
                    e.preventDefault()
                  }
                }}
                onChange={(e) => {
                  const digitsOnly = e.target.value.replace(/\D/g, '')
                  setPerson(i, { age: digitsOnly })
                }}
                placeholder="4+"
                className="w-full min-w-0 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-base text-white placeholder-frost/30 outline-none focus:border-ice-300/60 sm:text-sm"
              />
            </div>
            <div className="min-w-0">
              <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-frost/40">
                <span className="sm:hidden">Konki razmeri*</span>
                <span className="hidden sm:inline">Konki razmeri*</span>
              </p>
              <select
                value={p.skateSize}
                onChange={(e) => setPerson(i, { skateSize: e.target.value })}
                disabled={!skatesReady}
                className={`w-full min-w-0 appearance-none rounded-xl border px-3 py-2.5 text-base outline-none transition-colors sm:text-sm ${
                  !skatesReady
                    ? 'cursor-not-allowed border-white/10 bg-white/[0.03] text-frost/35'
                    : p.skateSize
                      ? 'border-ice-300/40 bg-white/[0.06] text-white'
                      : 'border-white/10 bg-white/[0.04] text-frost/50'
                }`}
              >
                <option value="" className="text-night-950">
                  {skatesLoading
                    ? 'Yüklənir…'
                    : skatesError
                      ? 'Əlçatmır'
                      : 'Seçin'}
                </option>
                {skatesSorted.map((skate) => {
                  const available = Number(skate.availableQuantity) || 0
                  const isFinished = available <= 0
                  const isLow = !isFinished && available <= 10

                  return (
                    <option
                      key={skate.id}
                      value={skate.size}
                      disabled={isFinished}
                      className={
                        isFinished
                          ? 'text-gray-400 bg-night-900'
                          : isLow
                            ? 'text-red-500 font-bold bg-night-900'
                            : 'text-white bg-night-900'
                      }
                    >
                      {skate.size}
                      {isFinished
                        ? ' (bitib)'
                        : isLow
                          ? ' (az qalıb)'
                          : ''}
                    </option>
                  )
                })}
              </select>
            </div>
          </div>
        ))}
      </div>

      {!ageValid && qty > 0 && (
        <p className="mt-4 flex items-center gap-2 text-sm font-semibold text-amber-200">
          <svg
            viewBox="0 0 24 24"
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <path d="M12 9v4" />
            <path d="M12 17h.01" />
            <circle cx="12" cy="12" r="9" />
          </svg>
          4 yaşından kiçik uşaqlar üçün bilet mümkün deyil.
        </p>
      )}

      <div className="mt-5 flex items-start gap-3 rounded-lg border border-amber-300/30 bg-amber-400/10 p-4">
        <input
          type="checkbox"
          id="agree"
          checked={agree}
          onChange={(e) => setAgree(e.target.checked)}
          className="mt-1 h-4 w-4 accent-amber-300"
        />
        <label
          htmlFor="agree"
          className="cursor-pointer text-sm text-amber-100/90"
        >
          Təsdiq edirəm ki, bütün iştirakçılar 4 yaşdan böyükdür və
          4 yaşından kiçik uşaqların buza girişinin qadağan olduğunu
          bilirəm.
        </label>
      </div>
    </div>
  )
}
