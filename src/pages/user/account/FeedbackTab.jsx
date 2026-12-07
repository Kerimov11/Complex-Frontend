import { formatDateTime } from './formatters'

/** «Geri dönüş» tabı: rəy formu və əvvəlki rəylər. */
export default function FeedbackTab({
  feedbackBusy,
  feedbackCategory,
  feedbackError,
  feedbackList,
  feedbackRating,
  feedbackSubject,
  feedbackSuccess,
  feedbackText,
  handleFeedbackSubmit,
  setFeedbackCategory,
  setFeedbackRating,
  setFeedbackSubject,
  setFeedbackText,
}) {
  return (
    <div className="mt-6 space-y-6">
      <div className="glass rounded-2xl border border-white/10 p-6 sm:p-7">
        <div className="border-b border-white/10 pb-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-ice-300">
            Müştəri məmnuniyyəti
          </div>
          <h3 className="mt-0.5 font-display text-lg font-bold text-white">
            Geri dönüş (Feedback)
          </h3>
          <p className="mt-1 text-xs text-frost/60">
            Buz Arenasında xidmət keyfiyyətini artırmaq üçün təklif, irad və ya təşəkkürünüzü bizimlə bölüşün.
          </p>
        </div>

        {feedbackSuccess && (
          <div className="mt-4 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-100">
            {feedbackSuccess}
          </div>
        )}
        {feedbackError && (
          <div className="mt-4 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-xs font-semibold text-red-100">
            {feedbackError}
          </div>
        )}

        <form onSubmit={handleFeedbackSubmit} className="mt-5 space-y-5">
          {/* Kateqoriya seçimi */}
          <div>
            <label className="mb-2 block text-xs font-semibold text-frost/80">
              Geri dönüşün növü:
            </label>
            <div className="flex flex-wrap gap-2">
              {['Təklif', 'Şikayət / İrad', 'Təşəkkür', 'Konki və Buz', 'Digər'].map((cat) => (
                <button
                  type="button"
                  key={cat}
                  onClick={() => setFeedbackCategory(cat)}
                  className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition-all ${
                    feedbackCategory === cat
                      ? 'border-ice-300 bg-ice-400/20 text-white shadow-sm'
                      : 'border-white/10 bg-white/[0.03] text-frost/60 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Ulduz Qiymətləndirməsi */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-frost/80">
              Xidmət qiymətləndirməsi:
            </label>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  type="button"
                  key={star}
                  onClick={() => setFeedbackRating(star)}
                  className="p-1 text-2xl transition-transform hover:scale-125 focus:outline-none"
                >
                  <span className={star <= feedbackRating ? 'text-amber-300' : 'text-white/20'}>
                    ★
                  </span>
                </button>
              ))}
              <span className="ml-2 text-xs font-bold text-amber-200">
                {feedbackRating === 5
                  ? 'Əla (5/5)'
                  : feedbackRating === 4
                    ? 'Yaxşı (4/5)'
                    : feedbackRating === 3
                      ? 'Orta (3/5)'
                      : feedbackRating === 2
                        ? 'Qənaətbəxş (2/5)'
                        : 'Zəif (1/5)'}
              </span>
            </div>
          </div>

          {/* Mövzu */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-frost/80">
              Mövzu / Qısa başlıq:
            </label>
            <input
              type="text"
              value={feedbackSubject}
              onChange={(e) => setFeedbackSubject(e.target.value)}
              placeholder="Məsələn: Konki təhvili zamanı növbə / Buzun keyfiyyəti"
              className="input-ice w-full"
            />
          </div>

          {/* Rəy mətni */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-frost/80">
              Rəy və ya təklifiniz: *
            </label>
            <textarea
              rows="4"
              value={feedbackText}
              onChange={(e) => setFeedbackText(e.target.value)}
              placeholder="Fikirlərinizi, təkliflərinizi və ya qarşılaşdığınız problemi ətraflı qeyd edin..."
              className="input-ice w-full resize-y"
              required
            />
          </div>

          <div className="flex items-center justify-end border-t border-white/10 pt-4">
            <button
              type="submit"
              disabled={feedbackBusy}
              className="btn-primary !px-6 !py-2.5 text-xs font-bold disabled:opacity-50"
            >
              {feedbackBusy ? 'Göndərilir…' : 'Geri dönüşü göndər'}
            </button>
          </div>
        </form>
      </div>

      {/* Əvvəlki Geri Dönüşlərim */}
      {feedbackList.length > 0 && (
        <div className="glass rounded-2xl border border-white/10 p-6">
          <div className="border-b border-white/10 pb-3">
            <h4 className="font-display text-sm font-bold text-white">
              Əvvəlki geri dönüşlərim ({feedbackList.length})
            </h4>
          </div>
          <div className="mt-4 space-y-3">
            {feedbackList.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white">{item.subject}</span>
                    <span className="rounded-md bg-white/10 px-2 py-0.5 text-[10px] text-frost/70">
                      {item.category}
                    </span>
                    <span className="text-amber-300 font-bold">
                      {'★'.repeat(item.rating || 5)}
                    </span>
                  </div>
                  <span className="text-[11px] text-frost/40">
                    {formatDateTime(item.createdAt)}
                  </span>
                </div>
                <p className="mt-2 leading-relaxed text-frost/80">
                  {item.message || item.text}
                </p>
                {item.adminReply && (
                  <div className="mt-3 rounded-lg border border-emerald-300/30 bg-emerald-400/10 p-3 text-emerald-100">
                    <div className="font-bold text-emerald-200">
                      ✓ Arena Administrasiyasının cavabı
                      {item.repliedAt ? ` (${formatDateTime(item.repliedAt)})` : ''}:
                    </div>
                    <p className="mt-1 leading-relaxed">{item.adminReply}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
