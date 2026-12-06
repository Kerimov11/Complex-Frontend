import { Component } from 'react'

/**
 * Render zamanı gözlənilməz xəta olarsa bütün səhifənin ağ ekrana çevrilməsinin qarşısını alır.
 * `resetKey` dəyişdikdə (məs. başqa səhifəyə keçid) xəta vəziyyəti təmizlənir.
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error, info) {
    // Production-da xarici log xidməti yoxdur; konsola yazırıq ki, brauzer alətlərində görünsün.
    console.error('UI xətası:', error, info?.componentStack)
  }

  componentDidUpdate(prevProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false })
    }
  }

  render() {
    if (!this.state.hasError) return this.props.children

    return (
      <div className="mx-auto max-w-xl px-4 pb-16 pt-28 text-center sm:px-6">
        <div className="glass-strong rounded-xl p-8">
          <h1 className="font-display text-2xl font-bold text-white">
            Gözlənilməz xəta baş verdi
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-frost/60">
            Səhifəni yenidən yükləyin. Problem təkrarlanarsa, administrasiya ilə əlaqə saxlayın.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn-primary !px-5 !py-2.5 text-sm"
            >
              Səhifəni yenilə
            </button>
            <a href="/" className="btn-ghost !px-5 !py-2.5 text-sm">
              Ana səhifə
            </a>
          </div>
        </div>
      </div>
    )
  }
}
