import { formatDateAZ } from '../../../utils/datetime'
import { formatDateTime } from './formatters'

/** «Sürüş statistikası» tabı. */
export default function StatsTab({
  skatingStats,
}) {
  return (
    <div className="mt-6 space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="glass rounded-2xl border border-white/10 p-5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-ice-300">
            Ümumi sürüş seansı
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-white">
            {skatingStats.totalSessions}
          </div>
          <div className="mt-1 text-xs text-frost/55">
            Tamamlanmış buz girişi
          </div>
        </div>

        <div className="glass rounded-2xl border border-emerald-300/20 p-5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
            Buzda keçirilən vaxt
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-white">
            {skatingStats.durationText}
          </div>
          <div className="mt-1 text-xs text-frost/55">
            Cəmi {skatingStats.totalMinutes} dəqiqə aktiv sürüş
          </div>
        </div>

        <div className="glass rounded-2xl border border-amber-300/20 p-5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-amber-200">
            Ən çox seçilən razmer
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-white">
            {skatingStats.favoriteSize}
          </div>
          <div className="mt-1 text-xs text-frost/55">
            Konki ölçüsü üzrə statistika
          </div>
        </div>

        <div className="glass rounded-2xl border border-sky-300/20 p-5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-sky-200">
            Cəmi iştirakçı
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-white">
            {skatingStats.totalParticipants} nəfər
          </div>
          <div className="mt-1 text-xs text-frost/55">
            Fərdi və qrup sürüşləri daxil
          </div>
        </div>
      </div>

      {skatingStats.monthly.length > 0 && (
        <div className="glass rounded-2xl border border-white/10 p-6">
          <div className="border-b border-white/10 pb-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-ice-300">
              Dinamika
            </div>
            <h3 className="mt-0.5 font-display text-lg font-bold text-white">
              Aylar üzrə sürüş aktivliyi
            </h3>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-6">
            {skatingStats.monthly.map((m) => (
              <div
                key={m.key}
                className="flex flex-col items-center rounded-xl border border-white/10 bg-white/[0.03] p-3"
              >
                <div className="flex h-24 w-full items-end justify-center">
                  <div
                    className="w-8 rounded-t-lg bg-gradient-to-t from-ice-500 to-emerald-400 transition-all"
                    style={{
                      height: `${Math.max(16, Math.round((m.count / skatingStats.maxMonthCount) * 100))}%`,
                    }}
                  />
                </div>
                <div className="mt-2 font-display text-sm font-bold text-white">
                  {m.count} seans
                </div>
                <div className="text-[11px] text-frost/55">{m.label}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="glass rounded-2xl border border-white/10 p-6">
        <div className="border-b border-white/10 pb-3">
          <div className="text-[11px] font-bold uppercase tracking-wider text-ice-300">
            Tarixçə
          </div>
          <h3 className="mt-0.5 font-display text-lg font-bold text-white">
            Son buz sürüşlərim
          </h3>
        </div>

        {skatingStats.recent.length === 0 ? (
          <p className="py-8 text-center text-sm text-frost/55">
            Hələ tamamlanmış buz sürüşünüz yoxdur. İlk biletinizi alıb buza çıxdıqdan sonra statistikanız burada formalaşacaq.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-white/10">
            {skatingStats.recent.map((item) => (
              <div
                key={item.ticketCode || item.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
              >
                <div>
                  <span className="font-mono font-bold text-white">
                    {item.ticketCode}
                  </span>
                  <span className="ml-2 text-frost/60">
                    {item.sessionDate
                      ? formatDateAZ(item.sessionDate)
                      : formatDateTime(item.checkedInAt || item.purchaseDate)}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-white/10 px-2.5 py-1 text-frost/80">
                    ⛸️ Razmer: {(item.skateSizes || []).join(', ') || '—'}
                  </span>
                  <span className="rounded-md bg-emerald-400/15 px-2.5 py-1 font-bold text-emerald-200">
                    {item.durationMinutes || 60} dəq · {item.participantCount || 1} nəfər
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
