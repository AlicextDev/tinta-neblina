/**
 * Som ambiente e efeitos (GDD 8), sintetizados na hora com Web Audio: nenhum
 * arquivo de áudio, nenhuma licença a registrar. Ambiente: chuva na janela,
 * lareira, carruagens que passam e o tique do relógio no último minuto.
 * Efeitos: papel, carimbo, lacre e telégrafo.
 *
 * O navegador só deixa tocar som depois de um gesto da pessoa; por isso o
 * motor começa mudo e liga no primeiro clique ou tecla.
 */

export type Efeito = 'folhear' | 'carimbo' | 'lacre' | 'telegrafo' | 'tique'

export interface Volumes {
  ligado: boolean
  /** 0 a 1. */
  ambiente: number
  efeitos: number
}

/** Ganho de cada camada do ambiente, antes do volume escolhido. */
export const MISTURA = { chuva: 0.22, lareira: 0.5, carruagem: 0.35 }

/** Volume final de uma camada: mudo zera tudo. */
export function ganho(v: Volumes, camada: 'ambiente' | 'efeitos'): number {
  if (!v.ligado) return 0
  return Math.max(0, Math.min(1, v[camada]))
}

/**
 * Tiques por segundo no último minuto: 1 com 60 s sobrando, 3 no fim, para o
 * relógio “acelerar” (GDD 8). Fora do último minuto, nenhum.
 */
export function tiquesPorSegundo(restanteMs: number): number {
  if (restanteMs <= 0 || restanteMs > 60_000) return 0
  return Math.round(1 + 2 * (1 - restanteMs / 60_000))
}

/** Ruído branco ou marrom (grave), em buffer para tocar em laço. */
function ruido(ctx: BaseAudioContext, segundos: number, tipo: 'branco' | 'marrom'): AudioBuffer {
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * segundos), ctx.sampleRate)
  const d = buf.getChannelData(0)
  let ultimo = 0
  for (let i = 0; i < d.length; i++) {
    const b = Math.random() * 2 - 1
    if (tipo === 'branco') d[i] = b
    else {
      ultimo = (ultimo + 0.02 * b) / 1.02
      d[i] = ultimo * 3.5
    }
  }
  return buf
}

class Motor {
  private ctx: AudioContext | null = null
  private mestreAmbiente: GainNode | null = null
  private mestreEfeitos: GainNode | null = null
  private branco: AudioBuffer | null = null
  private marrom: AudioBuffer | null = null
  private timers: number[] = []
  private volumes: Volumes = { ligado: true, ambiente: 0.5, efeitos: 0.7 }

  get pronto() {
    return this.ctx !== null
  }

  /** Com o contexto parado (aba escondida), nada se agenda: senão tudo tocaria junto na volta. */
  private get tocando() {
    return this.ctx?.state === 'running' && ganho(this.volumes, 'ambiente') > 0
  }

  /** Cria o contexto de áudio (precisa vir de um gesto) e começa o ambiente. */
  ligar() {
    if (this.ctx || typeof AudioContext === 'undefined') return
    const ctx = new AudioContext()
    this.ctx = ctx
    this.branco = ruido(ctx, 2, 'branco')
    this.marrom = ruido(ctx, 4, 'marrom')
    this.mestreAmbiente = ctx.createGain()
    this.mestreEfeitos = ctx.createGain()
    this.mestreAmbiente.connect(ctx.destination)
    this.mestreEfeitos.connect(ctx.destination)
    this.ajustar(this.volumes)
    this.chuva()
    this.lareira()
    this.agendarCarruagem()
    document.addEventListener('visibilitychange', this.aoMudarVisibilidade)
  }

  ajustar(v: Volumes) {
    this.volumes = v
    if (!this.ctx) return
    const t = this.ctx.currentTime
    this.mestreAmbiente!.gain.setTargetAtTime(ganho(v, 'ambiente'), t, 0.2)
    this.mestreEfeitos!.gain.setTargetAtTime(ganho(v, 'efeitos'), t, 0.05)
  }

  /** Para tudo e solta o áudio (ao sair da página e nos testes). */
  desligar() {
    for (const id of this.timers) clearTimeout(id)
    this.timers = []
    document.removeEventListener('visibilitychange', this.aoMudarVisibilidade)
    void this.ctx?.close()
    this.ctx = null
  }

  tocar(efeito: Efeito) {
    const ctx = this.ctx
    if (!ctx || ctx.state !== 'running' || !ganho(this.volumes, 'efeitos')) return
    const t = ctx.currentTime
    switch (efeito) {
      case 'folhear':
        return this.rajada(t, 0.14, { tipo: 'bandpass', de: 1800, ate: 4200, q: 0.8 }, 0.35)
      case 'carimbo':
        this.tom(t, 95, 48, 0.18, 0.9)
        return this.rajada(t, 0.05, { tipo: 'lowpass', de: 900, ate: 500, q: 0.7 }, 0.5)
      case 'lacre':
        for (const [atraso, forca] of [
          [0, 0.6],
          [0.028, 0.35],
          [0.07, 0.25],
        ])
          this.rajada(t + atraso, 0.018, { tipo: 'highpass', de: 1600, ate: 2400, q: 0.7 }, forca)
        return
      case 'telegrafo':
        // Um “PT” em morse: · − − ·   −
        ;[0.06, 0.18, 0.18, 0.06, 0, 0.18].reduce((inicio, dur) => {
          if (dur > 0) this.tom(t + inicio, 760, 760, dur, 0.12, 'square')
          return inicio + (dur || 0.12) + 0.07
        }, 0)
        return
      case 'tique':
        this.rajada(t, 0.012, { tipo: 'bandpass', de: 3200, ate: 3200, q: 4 }, 0.5)
        return this.tom(t, 2100, 1900, 0.02, 0.12)
    }
  }

  /** Agenda os tiques do próximo segundo, mais apressados quanto menos tempo sobra. */
  tiquetaque(restanteMs: number) {
    const n = tiquesPorSegundo(restanteMs)
    for (let i = 0; i < n; i++) this.depois(() => this.tocar('tique'), (i * 1000) / n)
  }

  // ———— ambiente ————

  private chuva() {
    const ctx = this.ctx!
    const fonte = ctx.createBufferSource()
    fonte.buffer = this.branco
    fonte.loop = true
    const banda = ctx.createBiquadFilter()
    banda.type = 'bandpass'
    banda.frequency.value = 1400
    banda.Q.value = 0.4
    const g = ctx.createGain()
    g.gain.value = MISTURA.chuva
    fonte.connect(banda).connect(g).connect(this.mestreAmbiente!)
    fonte.start()
    // Pingos mais grossos batendo no vidro.
    const pingo = () => {
      if (!this.ctx) return
      if (!this.tocando) return this.depois(pingo, 500)
      const t = this.ctx.currentTime
      this.rajada(
        t,
        0.008,
        { tipo: 'highpass', de: 3000, ate: 3000, q: 1 },
        0.05 + Math.random() * 0.08,
        true,
      )
      this.depois(pingo, 60 + Math.random() * 260)
    }
    pingo()
  }

  private lareira() {
    const ctx = this.ctx!
    const fonte = ctx.createBufferSource()
    fonte.buffer = this.marrom
    fonte.loop = true
    const grave = ctx.createBiquadFilter()
    grave.type = 'lowpass'
    grave.frequency.value = 260
    const g = ctx.createGain()
    g.gain.value = MISTURA.lareira * 0.5
    fonte.connect(grave).connect(g).connect(this.mestreAmbiente!)
    fonte.start()
    const estalo = () => {
      if (!this.ctx) return
      if (!this.tocando) return this.depois(estalo, 500)
      const t = this.ctx.currentTime
      const forca = Math.random() < 0.15 ? 0.5 : 0.12 + Math.random() * 0.15
      this.rajada(
        t,
        0.004 + Math.random() * 0.012,
        { tipo: 'lowpass', de: 2600, ate: 1800, q: 0.5 },
        forca * MISTURA.lareira,
        true,
      )
      this.depois(estalo, 90 + Math.random() * 700)
    }
    estalo()
  }

  /** De tempos em tempos, uma carruagem passa na rua, da esquerda para a direita. */
  private agendarCarruagem() {
    this.depois(
      () => {
        this.carruagem()
        this.agendarCarruagem()
      },
      25_000 + Math.random() * 35_000,
    )
  }

  private carruagem() {
    const ctx = this.ctx
    if (!ctx || !this.tocando) return
    const t = ctx.currentTime
    const dur = 7
    const pan = ctx.createStereoPanner()
    pan.pan.setValueAtTime(-0.8, t)
    pan.pan.linearRampToValueAtTime(0.8, t + dur)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(MISTURA.carruagem, t + dur * 0.45)
    g.gain.linearRampToValueAtTime(0, t + dur)
    pan.connect(g).connect(this.mestreAmbiente!)
    // Rodas no calçamento.
    const rodas = ctx.createBufferSource()
    rodas.buffer = this.marrom
    const filtro = ctx.createBiquadFilter()
    filtro.type = 'lowpass'
    filtro.frequency.value = 420
    rodas.connect(filtro).connect(pan)
    rodas.start(t)
    rodas.stop(t + dur)
    // Cascos: dois cavalos, quatro batidas por passada.
    for (let s = 0.3; s < dur - 0.3; s += 0.42) {
      for (const d of [0, 0.09, 0.21, 0.29]) {
        const o = ctx.createOscillator()
        o.frequency.setValueAtTime(220 + Math.random() * 60, t + s + d)
        o.frequency.exponentialRampToValueAtTime(120, t + s + d + 0.05)
        const gc = ctx.createGain()
        gc.gain.setValueAtTime(0.0001, t + s + d)
        gc.gain.exponentialRampToValueAtTime(0.5, t + s + d + 0.004)
        gc.gain.exponentialRampToValueAtTime(0.0001, t + s + d + 0.06)
        o.connect(gc).connect(pan)
        o.start(t + s + d)
        o.stop(t + s + d + 0.07)
      }
    }
  }

  // ———— peças ————

  private rajada(
    t: number,
    dur: number,
    f: { tipo: BiquadFilterType; de: number; ate: number; q: number },
    forca: number,
    ambiente = false,
  ) {
    const ctx = this.ctx!
    const fonte = ctx.createBufferSource()
    fonte.buffer = this.branco
    const filtro = ctx.createBiquadFilter()
    filtro.type = f.tipo
    filtro.Q.value = f.q
    filtro.frequency.setValueAtTime(f.de, t)
    filtro.frequency.linearRampToValueAtTime(f.ate, t + dur)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, forca), t + Math.min(0.004, dur / 3))
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    fonte
      .connect(filtro)
      .connect(g)
      .connect(ambiente ? this.mestreAmbiente! : this.mestreEfeitos!)
    fonte.start(t, Math.random() * 1.5)
    fonte.stop(t + dur + 0.02)
  }

  private tom(
    t: number,
    de: number,
    ate: number,
    dur: number,
    forca: number,
    forma: OscillatorType = 'sine',
  ) {
    const ctx = this.ctx!
    const o = ctx.createOscillator()
    o.type = forma
    o.frequency.setValueAtTime(de, t)
    o.frequency.exponentialRampToValueAtTime(ate, t + dur)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(forca, t + 0.005)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(g).connect(this.mestreEfeitos!)
    o.start(t)
    o.stop(t + dur + 0.02)
  }

  private depois(fn: () => void, ms: number) {
    const id = window.setTimeout(() => {
      this.timers = this.timers.filter((x) => x !== id)
      fn()
    }, ms)
    this.timers.push(id)
  }

  /** Com a aba escondida o som para, como o relógio. */
  private aoMudarVisibilidade = () => {
    if (!this.ctx) return
    if (document.visibilityState === 'hidden') void this.ctx.suspend()
    else void this.ctx.resume()
  }
}

export const som = new Motor()
