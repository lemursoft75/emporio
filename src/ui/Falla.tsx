import { Component, type ReactNode } from 'react'

/** Si una pantalla falla, el juego no se queda congelado: lo dice y deja seguir desde donde ibas. */
export class Falla extends Component<{ children: ReactNode; menu: () => void }, { e: Error | null; vez: number }> {
  state = { e: null as Error | null, vez: 0 }
  static getDerivedStateFromError(e: unknown) { return { e: e instanceof Error ? e : new Error(String(e)) } }
  render() {
    const { e, vez } = this.state
    if (!e) return <div key={vez} style={{ display: 'contents' }}>{this.props.children}</div>
    const donde = (e.stack ?? '').split('\n').slice(0, 3).join(' ').replace(/https?:\/\/[^\s)]*\//g, '').slice(0, 260)
    return <div className="velo"><div role="alertdialog" aria-modal="true" aria-labelledby="t-falla"><h2 id="t-falla">Algo falló en esta pantalla</h2><p>Tu partida sigue guardada. Puedes continuar donde ibas.</p><p className="nota">Si se repite, manda una captura de esto: {donde || e.message}</p>
      <button className="principal" onClick={() => this.setState({ e: null, vez: vez + 1 })}>Continuar mi partida</button><button className="ancho" onClick={() => { this.setState({ e: null, vez: vez + 1 }); this.props.menu() }}>Ir al menú</button></div></div>
  }
}
