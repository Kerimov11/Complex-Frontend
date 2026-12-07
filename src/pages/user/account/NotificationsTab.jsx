import { formatDateTime } from './formatters'

/** «Bildirişlər» tabı. */
export default function NotificationsTab({
  generatedNotifications,
  handleNotificationsToggle,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  notificationsEnabled,
  readNotificationIds,
}) {
  return (
    <div className="mt-6 space-y-5">
      <div className="glass rounded-2xl border border-white/10 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-ice-300">
              Canlı xəbərdarlıqlar və statuslar
            </div>
            <h3 className="mt-0.5 font-display text-lg font-bold text-white">
              Hesab bildirişləri
            </h3>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-frost/70">
                Bildirişlər:
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={notificationsEnabled}
                onClick={handleNotificationsToggle}
                className={`relative inline-flex h-6 w-12 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-200 ${
                  notificationsEnabled
                    ? 'border-emerald-300/50 bg-emerald-500/30'
                    : 'border-white/15 bg-white/10'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full transition-transform duration-200 ${
                    notificationsEnabled
                      ? 'translate-x-6 bg-emerald-200 shadow-sm'
                      : 'translate-x-1 bg-frost/50'
                  }`}
                />
              </button>
              <span
                className={`text-xs font-bold ${
                  notificationsEnabled ? 'text-emerald-200' : 'text-frost/50'
                }`}
              >
                {notificationsEnabled ? 'Aktiv' : 'Bağlı'}
              </span>
            </div>

            {notificationsEnabled && generatedNotifications.length > 0 && (
              <button
                type="button"
                onClick={markAllNotificationsAsRead}
                className="btn-ghost !px-3 !py-1 text-[11px]"
              >
                Hamısını oxunmuş et
              </button>
            )}
          </div>
        </div>

        {!notificationsEnabled ? (
          <div className="py-10 text-center">
            <span className="text-4xl">🔕</span>
            <h4 className="mt-3 font-display text-base font-bold text-white">
              Bildirişlər hazırda söndürülüb
            </h4>
            <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-frost/60">
              Bilet təsdiqi, konki hazırlığı və turniket girişləri barədə canlı bildirişləri almaq üçün yuxarıdakı keçidlə bildirişləri aktivləşdirin.
            </p>
            <button
              type="button"
              onClick={handleNotificationsToggle}
              className="btn-primary mt-4 !px-4 !py-2 text-xs"
            >
              Bildirişləri aktivləşdir
            </button>
          </div>
        ) : generatedNotifications.length === 0 ? (
          <div className="py-12 text-center text-sm text-frost/50">
            <span className="text-3xl">🔔</span>
            <p className="mt-2 font-semibold text-white">Hələlik yeni bildiriş yoxdur</p>
            <p className="mt-1 text-xs text-frost/50">
              Bilet aldıqda və ya kassir/könüllü heyəti tərəfindən status dəyişdikdə bildirişlər burada görünəcək.
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {generatedNotifications.map((n) => {
              const isRead = readNotificationIds.includes(n.id)
              return (
                <div
                  key={n.id}
                  onClick={() => markNotificationAsRead(n.id)}
                  className={`group relative flex cursor-pointer items-start gap-4 rounded-xl border p-4 transition-all duration-150 ${
                    isRead
                      ? 'border-white/5 bg-white/[0.02] opacity-75 hover:bg-white/[0.04]'
                      : 'border-ice-300/30 bg-ice-400/10 shadow-sm hover:border-ice-300/50'
                  }`}
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/[0.06] text-xl">
                    {n.icon}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <h4 className="font-display text-sm font-bold text-white">
                          {n.title}
                        </h4>
                        <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-semibold text-frost/60">
                          {n.badge}
                        </span>
                        {!isRead && (
                          <span className="h-2 w-2 rounded-full bg-ice-300 shadow-sm" />
                        )}
                      </div>
                      <span className="text-[11px] text-frost/45">
                        {formatDateTime(n.date)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-frost/75">
                      {n.message}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
