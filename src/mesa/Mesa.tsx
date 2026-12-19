import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { casoPorId, casos, type CasoCarregado } from '../caso/casos'
import { REFERENCIAS, type Documento, type Referencia as Ref } from '../caso/schema'
import { descontoDicas, efeitosDasDicas, type NivelDica } from '../caso/dicas'
import { pontuar } from '../caso/pontuacao'
import { CUSTO_TELEGRAMA_MS, fracaoRestante, prazoMs, restanteMs } from '../caso/relogio'
import { useMesa, type Pose } from '../estado/mesa'
import { escalaDeLeitura, useOpcoes } from '../estado/opcoes'
import { proximo, useProgresso } from '../estado/progresso'
import { useTela } from '../estado/tela'
import { Caderno } from '../caderno/Caderno'
import { recortar, trechoNaSelecao, type Recorte } from '../caderno/recortes'
import { Quadro } from '../quadro/Quadro'
import { som } from '../som/som'
import { enviarNota, pedirInicio } from '../ranking/cliente'
import { Relatorio } from '../relatorio/Relatorio'
import { montarEntrega } from '../relatorio/entrega'
import { Atmosfera } from './Atmosfera'
import { Escrivaninha } from './Escrivaninha'
import { Opcoes } from './Opcoes'
import { montarGavetas, restantes } from './gavetas'
import { Lampada } from './Lampada'
import { Lupa } from './Lupa'
import { Referencia } from './Referencia'
import { Relogio } from './Relogio'
import { Telegrama } from './Telegrama'
import { criarCorpo, criarLaco, pintar, type Corpo } from './mola'
import './mesa.css'
import './documentos.css'

export const LARGURA = 1280
export const ALTURA = 720
/** Linha onde a escrivaninha termina e começa o tampo da mesa. */
const TAMPO = 262
const CENTRO_PASTA: [number, number] = [640, 470]
/** Borda esquerda do caderno aberto: os papéis ficam à esquerda dela. */
export const BORDA_CADERNO = 984

const ESCRIVANINHA = { x: 200, y: 16, w: 880, h: 240, colunas: 6 }

/** O cartão da dica 3 entra na mesa como um papel a mais. */
const CARTAO_PERGUNTA = 'doc-cartao-pergunta'

function centroEscaninho(i: number): [number, number] {
  const { x, y, w, h, colunas } = ESCRIVANINHA
  const col = i % colunas
  const linha = Math.floor(i / colunas)
  const cw = w / colunas
  const ch = (h - 22) / 2
  return [x + cw * (col + 0.5), y + 22 + ch * (linha + 0.5)]
}

function limitar(d: Documento, x: number, y: number, caderno: boolean): [number, number] {
  const [w, h] = d.tamanho
  const direita = caderno ? BORDA_CADERNO - w * 0.45 : LARGURA - w * 0.3
  return [Math.min(direita, Math.max(w * 0.3, x)), Math.min(ALTURA - h * 0.25, Math.max(TAMPO + h * 0.15, y))]
}

function poseInicial(d: Documento): Pose {
  return { x: d.posicao[0], y: d.posicao[1], r: d.posicao[2] }
}

/** Espalha os papéis da mesa numa grade, sem sobrepor. */
function poseArrumada(docs: Documento[], caderno: boolean): Record<string, Pose> {
  const n = docs.length
  const colunas = Math.min(n, 4)
  const linhas = Math.ceil(n / colunas)
  const largura = caderno ? BORDA_CADERNO : LARGURA
  const poses: Record<string, Pose> = {}
  docs.forEach((d, i) => {
    const col = i % colunas
    const linha = Math.floor(i / colunas)
    const x = 150 + ((largura - 300) / colunas) * (col + 0.5)
    const y = TAMPO + 60 + ((ALTURA - TAMPO - 100) / linhas) * (linha + 0.5)
    poses[d.id] = { x, y, r: i % 2 ? 1.5 : -1.5 }
  })
  return poses
}

/** Novo alvo da mola de um papel (a mola leva o papel até lá). */
function mirar(c: Corpo, x: number, y: number) {
  c.tx = x
  c.ty = y
}

const escapar = (s: string) =>
  s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)

type Janela = null | 'quadro' | 'relatorio' | 'opcoes' | 'telegrama' | Ref

const ehReferencia = (j: Janela): j is Ref => j !== null && (REFERENCIAS as readonly string[]).includes(j)

export function Mesa({ dados }: { dados: CasoCarregado }) {
  const { caso, solucao } = dados
  const mesa = useMesa()
  const letraLegivel = useOpcoes((o) => o.letraLegivel)
  const relaxado = useOpcoes((o) => o.relaxado)
  // Relógio do caso (GDD 4.6): null no tutorial e no modo relaxado.
  const prazo = prazoMs(caso, relaxado)
  const restante = prazo === null ? null : restanteMs(prazo, mesa.gastoMs)
  // Lâmpada de exame (Arquivo 2) e papéis virados no verso.
  const temLampada = caso.ferramentas.includes('lampada')
  const virados = useMemo(() => new Set(mesa.versos), [mesa.versos])
  const virarPapel = (id: string) => {
    useMesa.getState().virar(id)
    som.tocar('folhear')
  }
  const { iniciarCaso } = mesa
  const palco = useRef<HTMLDivElement>(null)
  const escala = useRef({ k: 1, x: 0, y: 0 })
  const corpos = useRef(new Map<string, Corpo>())
  const origens = useRef(new Map<string, [number, number]>())
  const elementos = useRef(new Map<string, HTMLDivElement>())
  const laco = useRef(criarLaco())
  const [ampliado, setAmpliado] = useState<string | null>(null)
  const [janela, setJanela] = useState<Janela>(null)
  const [shift, setShift] = useState(false)
  const [brilhoAte, setBrilhoAte] = useState(0)
  const [balanca, setBalanca] = useState<number | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const [novoRecorte, setNovoRecorte] = useState<string | null>(null)
  const [selecao, setSelecao] = useState<{
    texto: string
    trecho: string | null
    doc: string
    x: number
    y: number
  } | null>(null)
  const [piscar, setPiscar] = useState<{ doc: string; trecho: string; vez: number } | null>(null)

  useEffect(() => iniciarCaso(caso.id), [caso.id, iniciarCaso])
  useEffect(() => () => laco.current.parar(), [])

  // Palco fixo de 1280 × 720, escalado para caber na janela.
  useLayoutEffect(() => {
    const ajustar = () => {
      const k = Math.min(innerWidth / LARGURA, innerHeight / ALTURA)
      const x = (innerWidth - LARGURA * k) / 2
      const y = (innerHeight - ALTURA * k) / 2
      escala.current = { k, x, y }
      if (palco.current) palco.current.style.transform = `translate(${x}px,${y}px) scale(${k})`
    }
    ajustar()
    addEventListener('resize', ajustar)
    return () => removeEventListener('resize', ajustar)
  }, [])

  const paraPalco = useCallback((e: { clientX: number; clientY: number }): [number, number] => {
    const { k, x, y } = escala.current
    return [(e.clientX - x) / k, (e.clientY - y) / k]
  }, [])

  const gavetas = useMemo(() => montarGavetas(caso), [caso])
  const efeitos = useMemo(() => efeitosDasDicas(caso, mesa.dicas), [caso, mesa.dicas])

  // Documentos do caso mais o cartão da pergunta, quando a dica 3 foi aberta.
  const { documentos, html } = useMemo(() => {
    if (!efeitos.pergunta) return { documentos: caso.documentos, html: dados.html }
    const cartao: Documento = {
      id: CARTAO_PERGUNTA,
      nome: 'Pergunta do inspetor',
      tipo: 'cartao',
      local: 'escaninho',
      frente: 'cartao-pergunta.html',
      verso: null,
      tamanho: [230, 120],
      posicao: [200, 560, -4],
      trechos: [],
    }
    return {
      documentos: [...caso.documentos, cartao],
      html: {
        ...dados.html,
        [cartao.frente]: `<div class="d-card"><small>Dica 3 · Pergunta do inspetor</small>${escapar(efeitos.pergunta)}</div>`,
      },
    }
  }, [caso, dados.html, efeitos.pergunta])

  const doc = useCallback((id: string) => documentos.find((d) => d.id === id)!, [documentos])
  const nomeDoc = useCallback(
    (id: string) => documentos.find((d) => d.id === id)?.nome ?? 'documento',
    [documentos],
  )
  const naMesa = documentos.filter((d) => mesa.poses[d.id])
  const cadernoAberto = mesa.caderno.aberto

  // Cria o corpo de cada papel que acabou de chegar à mesa e o faz voar da origem.
  useLayoutEffect(() => {
    for (const d of naMesa) {
      const el = elementos.current.get(d.id)
      if (!el || corpos.current.get(d.id)?.el === el) continue
      const pose = mesa.poses[d.id]
      const origem = origens.current.get(d.id)
      const c = origem
        ? criarCorpo(el, d.tamanho[0], d.tamanho[1], origem[0], origem[1], 0)
        : criarCorpo(el, d.tamanho[0], d.tamanho[1], pose.x, pose.y, pose.r)
      if (origem) c.s = 0.4
      c.tx = pose.x
      c.ty = pose.y
      c.tr = pose.r
      corpos.current.set(d.id, c)
      origens.current.delete(d.id)
      pintar(c)
      laco.current.acordar(c)
    }
  })

  // A dica Foco marca o trecho no papel (e na lupa, que clona o papel).
  useLayoutEffect(() => {
    for (const el of elementos.current.values())
      for (const t of el.querySelectorAll<HTMLElement>('[data-t]'))
        t.classList.toggle('marca', efeitos.marcados.has(t.dataset.t!))
  })

  // Ao abrir o caderno, os papéis que ficariam por baixo dele vêm para a esquerda.
  useEffect(() => {
    if (!cadernoAberto) return
    const ajustes: Record<string, Pose> = {}
    for (const [id, c] of corpos.current) {
      const d = documentos.find((x) => x.id === id)
      if (!d || id === ampliado) continue
      const [x, y] = limitar(d, c.tx, c.ty, true)
      if (x !== c.tx || y !== c.ty) {
        mirar(c, x, y)
        laco.current.acordar(c)
        ajustes[id] = { x, y, r: c.tr }
      }
    }
    if (Object.keys(ajustes).length) useMesa.getState().arrumar(ajustes)
  }, [cadernoAberto, documentos, ampliado])

  const avisar = useCallback((texto: string, ms = 2200) => {
    setAviso(texto)
    setTimeout(() => setAviso((a) => (a === texto ? null : a)), ms)
  }, [])

  // O modo relaxado num caso com relógio tira o caso do ranking.
  const { usarModoRelaxado, passarTempo } = mesa
  useEffect(() => {
    if (relaxado && caso.tempoLimiteMin !== null && mesa.pastaAberta) usarModoRelaxado()
  }, [relaxado, caso.tempoLimiteMin, mesa.pastaAberta, usarModoRelaxado])

  // O relógio anda com a pasta aberta, a página visível e o caso sem resultado.
  const relogioAndando = prazo !== null && mesa.pastaAberta && !mesa.resultado
  useEffect(() => {
    if (!relogioAndando) return
    let antes = performance.now()
    const id = setInterval(() => {
      const agora = performance.now()
      if (document.visibilityState === 'visible') passarTempo(agora - antes)
      antes = agora
    }, 1000)
    return () => clearInterval(id)
  }, [relogioAndando, passarTempo])

  // Partida ranqueada: quando o relógio começa, o servidor anota a hora (uma vez por partida).
  // Só com apelido escolhido: sem ele nada vai para o ranking. Quem escolhe o apelido no meio
  // do caso ganha o registro nessa hora; o relógio do navegador continua valendo como teto.
  const apelido = useOpcoes((o) => o.apelido)
  const pedindoInicio = useRef(false)
  useEffect(() => {
    if (!apelido || !relogioAndando || mesa.relaxado || mesa.inicioRanking || pedindoInicio.current) return
    pedindoInicio.current = true
    void pedirInicio(caso.id).then((id) => {
      pedindoInicio.current = false
      if (id && useMesa.getState().casoId === caso.id) useMesa.getState().guardarInicioRanking(id)
    })
  }, [apelido, relogioAndando, mesa.relaxado, mesa.inicioRanking, caso.id])

  // Avisos de prazo para quem não está olhando o relógio (e para o leitor de tela).
  const restanteAntes = useRef(restante)
  useEffect(() => {
    const antes = restanteAntes.current
    restanteAntes.current = restante
    if (antes === null || restante === null || restante >= antes) return
    if (antes > 300_000 && restante <= 300_000 && restante > 0) avisar('Faltam 5 minutos para o prazo.', 4000)
    else if (antes > 60_000 && restante <= 60_000 && restante > 0)
      avisar('Falta 1 minuto para o prazo.', 4000)
    else if (antes > 0 && restante === 0)
      avisar('O prazo acabou. Você ainda pode acusar, mas sem bônus de tempo.', 6000)
    // No último minuto o relógio de bolso tiquetaqueia cada vez mais depressa (GDD 8).
    som.tiquetaque(restante)
  }, [restante, avisar])

  const mandarTelegrama = () => {
    const doc = caso.documentos.find((d) => d.id === caso.telegrama?.documento)
    if (!doc || mesa.telegrama) return
    mesa.mandarTelegrama(prazo === null ? 0 : CUSTO_TELEGRAMA_MS)
    som.tocar('telegrafo')
    origens.current.set(doc.id, [120, -160])
    mesa.porNaMesa(doc.id, poseInicial(doc))
    setJanela(null)
    avisar('Chegou a resposta do telegrama.', 3000)
  }

  const abrirPasta = () => {
    const poses: Record<string, Pose> = {}
    for (const d of caso.documentos.filter((d) => d.local === 'mesa')) {
      poses[d.id] = poseInicial(d)
      origens.current.set(d.id, CENTRO_PASTA)
    }
    mesa.abrirPasta(poses)
    som.tocar('folhear')
  }

  const balancar = (i: number) => {
    setBalanca(null)
    requestAnimationFrame(() => setBalanca(i))
    setTimeout(() => setBalanca((b) => (b === i ? null : b)), 450)
  }

  const usarEscaninho = (i: number) => {
    const g = gavetas[i]
    if (g.tipo === 'referencia') return setJanela(g.ref)
    if (g.tipo === 'lupa') return mesa.alternarLupa()
    if (g.tipo === 'lampada') return temLampada ? mesa.alternarLampada() : balancar(i)
    if (!mesa.pastaAberta) return balancar(i)
    if (g.tipo === 'documento') {
      const [proximo] = restantes(g, (id) => !!mesa.poses[id])
      if (!proximo) return
      origens.current.set(proximo.id, centroEscaninho(i))
      mesa.porNaMesa(proximo.id, poseInicial(proximo))
      som.tocar('folhear')
    }
    if (g.tipo === 'dica') abrirDica(g.nivel, i)
  }

  const abrirDica = (n: NivelDica, i: number) => {
    if (mesa.dicas.includes(n)) return
    mesa.abrirDica(n)
    som.tocar('lacre')
    setBrilhoAte(Date.now() + 7000)
    setTimeout(() => setBrilhoAte(0), 7000)
    if (caso.dicas[n - 1].nivel === 'pergunta') {
      origens.current.set(CARTAO_PERGUNTA, centroEscaninho(i))
      mesa.porNaMesa(CARTAO_PERGUNTA, { x: 200, y: 560, r: -4 })
    }
  }

  // Documentos (ou escaninhos com o documento ainda guardado) que brilham por uma dica recente.
  const brilhando = brilhoAte > 0
  const escaninhosBrilhando = useMemo(() => {
    const s = new Set<number>()
    if (!brilhando) return s
    gavetas.forEach((g, i) => {
      if (
        g.tipo === 'documento' &&
        restantes(g, (id) => !!mesa.poses[id]).some((d) => efeitos.brilham.has(d.id))
      )
        s.add(i)
    })
    return s
  }, [brilhando, gavetas, efeitos, mesa.poses])

  const ampliar = useCallback(
    (id: string) => {
      const c = corpos.current.get(id)
      if (!c) return
      const d = doc(id)
      useMesa.getState().trazerParaFrente(id)
      const comCaderno = useMesa.getState().caderno.aberto
      c.tx = comCaderno ? BORDA_CADERNO / 2 : LARGURA / 2
      c.tr = 0
      c.ts = Math.min(
        escalaDeLeitura(d.tamanho, useOpcoes.getState().leitura),
        comCaderno ? (BORDA_CADERNO - 24) / d.tamanho[0] : Infinity,
      )
      // Documento muito alto sobe um pouco para não passar da borda de baixo.
      c.ty = d.tamanho[1] * c.ts > 600 ? 360 : 380
      laco.current.acordar(c)
      setAmpliado(id)
    },
    [doc],
  )

  const fecharAmpliado = useCallback(() => {
    if (!ampliado) return
    const c = corpos.current.get(ampliado)
    const pose = useMesa.getState().poses[ampliado]
    if (c && pose) {
      c.tx = pose.x
      c.ty = pose.y
      c.tr = pose.r
      c.ts = 1
      laco.current.acordar(c)
    }
    getSelection()?.removeAllRanges()
    setSelecao(null)
    setAmpliado(null)
  }, [ampliado])

  const arrumar = useCallback(() => {
    const s = useMesa.getState()
    if (!s.pastaAberta) return
    fecharAmpliado()
    const poses = poseArrumada(
      documentos.filter((d) => s.poses[d.id]),
      s.caderno.aberto,
    )
    for (const [id, p] of Object.entries(poses)) {
      const c = corpos.current.get(id)
      if (!c) continue
      c.tx = p.x
      c.ty = p.y
      c.tr = p.r
      laco.current.acordar(c)
    }
    s.arrumar(poses)
  }, [documentos, fecharAmpliado])

  const abrirQuadro = useCallback(() => {
    fecharAmpliado()
    setJanela('quadro')
  }, [fecharAmpliado])

  const abrirRelatorio = useCallback(() => {
    if (!useMesa.getState().pastaAberta) return
    fecharAmpliado()
    useMesa.getState().abrirCaderno(true, 'recortes')
    setJanela('relatorio')
  }, [fecharAmpliado])

  const fecharJanela = useCallback(() => setJanela(null), [])

  // Seleção de texto no papel ampliado: aparece a barra “Recortar para o caderno”.
  useEffect(() => {
    if (!ampliado) return
    const conferir = () =>
      setTimeout(() => {
        const sel = getSelection()
        const el = elementos.current.get(ampliado)
        if (!sel || sel.isCollapsed || !sel.rangeCount || !el) return setSelecao(null)
        const range = sel.getRangeAt(0)
        if (!el.contains(range.startContainer) || !el.contains(range.endContainer)) return setSelecao(null)
        const caixa = range.getBoundingClientRect()
        const [x, yBaixo] = paraPalco({ clientX: caixa.left + caixa.width / 2, clientY: caixa.bottom })
        const [, yCima] = paraPalco({ clientX: 0, clientY: caixa.top })
        setSelecao({
          texto: sel.toString(),
          trecho: trechoNaSelecao(range, el),
          doc: ampliado,
          x,
          y: yBaixo + 58 < ALTURA - 66 ? yBaixo + 10 : Math.max(8, yCima - 58),
        })
      }, 0)
    const teclaSolta = (e: KeyboardEvent) => e.shiftKey && conferir()
    document.addEventListener('pointerup', conferir)
    document.addEventListener('keyup', teclaSolta)
    return () => {
      document.removeEventListener('pointerup', conferir)
      document.removeEventListener('keyup', teclaSolta)
    }
  }, [ampliado, paraPalco])

  const recortarSelecao = () => {
    if (!selecao) return
    const s = useMesa.getState()
    const r = recortar(s.recortes, s.seq, selecao)
    getSelection()?.removeAllRanges()
    setSelecao(null)
    if (r.tipo === 'longo') return avisar('Recorte uma frase curta, de até uma linha ou duas.')
    if (r.tipo === 'curto') return
    if (r.tipo === 'repetido') {
      s.abrirCaderno(true, 'recortes')
      setNovoRecorte(r.id)
      return avisar('Esse trecho já está no caderno.')
    }
    s.guardarRecorte(r.recorte)
    setNovoRecorte(r.recorte.id)
    setTimeout(() => setNovoRecorte((n) => (n === r.recorte.id ? null : n)), 1700)
  }

  const irParaOrigem = (r: Recorte) => {
    if (janela === 'relatorio' || !useMesa.getState().poses[r.doc]) return
    if (janela === 'quadro') setJanela(null)
    if (ampliado !== r.doc) {
      fecharAmpliado()
      ampliar(r.doc)
    }
    // O trecho pode estar no verso: o papel vira para o lado dele.
    const doc = caso.documentos.find((d) => d.id === r.doc)
    if (r.trecho && doc?.verso) {
      const noVerso = (html[doc.verso] ?? '').includes(`data-t="${r.trecho}"`)
      useMesa.getState().virar(r.doc, noVerso)
    }
    if (r.trecho) setPiscar({ doc: r.doc, trecho: r.trecho, vez: Date.now() })
  }

  useEffect(() => {
    if (!piscar) return
    const alvo = elementos.current.get(piscar.doc)?.querySelector(`[data-t="${piscar.trecho}"]`)
    alvo?.classList.remove('pisca')
    void (alvo as HTMLElement | undefined)?.offsetWidth
    alvo?.classList.add('pisca')
    const t = setTimeout(() => alvo?.classList.remove('pisca'), 3200)
    return () => clearTimeout(t)
  }, [piscar])

  const entregar = () => {
    const s = useMesa.getState()
    const entrega = montarEntrega(caso, s, s.tentativas === 0 ? 1 : 2, fracaoRestante(prazo, s.gastoMs))
    const r = pontuar(solucao, entrega)
    s.registrarEntrega(r)
    som.tocar('carimbo')
    if (!r.devolvido) useProgresso.getState().registrar(caso.id, r)
    if (r.resolvido) void enviarNota(caso.id, entrega, s.relaxado, s.inicioRanking)
  }

  const idSeguinte = proximo(
    casos.map((c) => c.caso.id),
    caso.id,
  )
  const casoSeguinte = idSeguinte ? casoPorId(idSeguinte)?.caso : undefined

  const recomecar = () => {
    setAmpliado(null)
    setJanela(null)
    setSelecao(null)
    corpos.current.clear()
    mesa.recomecar()
  }

  // Teclado (GDD 7): Shift lupa, C caderno, Q quadro, R arrumar, Esc/Espaço fecham.
  useEffect(() => {
    const digitando = (e: KeyboardEvent) =>
      e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement
    const desce = (e: KeyboardEvent) => {
      if (e.key === 'Shift' && !digitando(e)) return setShift(true)
      if (janela === 'quadro') return // o quadro trata o próprio teclado
      if (e.key === 'Escape') {
        if (janela) return setJanela(null)
        if (selecao) {
          getSelection()?.removeAllRanges()
          return setSelecao(null)
        }
        return fecharAmpliado()
      }
      if (digitando(e) || janela || e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === ' ' && ampliado) {
        e.preventDefault()
        fecharAmpliado()
      } else if (e.key === 'r' || e.key === 'R') arrumar()
      else if (e.key === 'c' || e.key === 'C') {
        const s = useMesa.getState()
        s.abrirCaderno(!s.caderno.aberto)
      } else if (e.key === 'q' || e.key === 'Q') abrirQuadro()
      else if ((e.key === 'l' || e.key === 'L') && temLampada) useMesa.getState().alternarLampada()
    }
    const sobe = (e: KeyboardEvent) => e.key === 'Shift' && setShift(false)
    const perdeu = () => setShift(false)
    addEventListener('keydown', desce)
    addEventListener('keyup', sobe)
    addEventListener('blur', perdeu)
    // Sinal para os testes de ponta a ponta: os atalhos já respondem.
    palco.current?.setAttribute('data-atalhos', 'prontos')
    return () => {
      removeEventListener('keydown', desce)
      removeEventListener('keyup', sobe)
      removeEventListener('blur', perdeu)
    }
  }, [ampliado, janela, selecao, arrumar, fecharAmpliado, abrirQuadro, temLampada])

  // Arrastar: a posição segue o ponteiro; a velocidade inclina o papel.
  const arrasto = useRef<{ id: string; dx: number; dy: number; r0: number; ux: number; t: number } | null>(
    null,
  )

  const aoApertar = (id: string) => (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    if (ampliado) {
      if (ampliado !== id) fecharAmpliado()
      return
    }
    const c = corpos.current.get(id)
    if (!c) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const [px, py] = paraPalco(e)
    mesa.trazerParaFrente(id)
    som.tocar('folhear')
    arrasto.current = { id, dx: c.x - px, dy: c.y - py, r0: c.tr, ux: px, t: performance.now() }
    c.preso = true
    c.ts = 1.04
    e.currentTarget.classList.add('arrastando')
    laco.current.acordar(c)
  }

  const aoMover = (e: React.PointerEvent<HTMLDivElement>) => {
    const a = arrasto.current
    if (!a) return
    const c = corpos.current.get(a.id)!
    const [px, py] = paraPalco(e)
    const [x, y] = limitar(doc(a.id), px + a.dx, py + a.dy, cadernoAberto)
    const agora = performance.now()
    const vel = (px - a.ux) / Math.max(8, agora - a.t)
    a.ux = px
    a.t = agora
    c.x = c.tx = x
    c.y = c.ty = y
    c.tr = a.r0 + Math.max(-8, Math.min(8, vel * 6))
  }

  const aoSoltar = (e: React.PointerEvent<HTMLDivElement>) => {
    const a = arrasto.current
    if (!a) return
    arrasto.current = null
    const c = corpos.current.get(a.id)!
    c.preso = false
    c.ts = 1
    c.tr = a.r0
    e.currentTarget.classList.remove('arrastando')
    laco.current.acordar(c)
    mesa.mover(a.id, { x: c.tx, y: c.ty, r: c.tr })
  }

  const desconto = descontoDicas(mesa.dicas, caso.dicasGratis)
  const usados = new Set(Object.values(mesa.escolhas).map((e) => e?.recorte ?? ''))

  return (
    <div className="vista">
      <div className={`palco${letraLegivel ? ' letra-legivel' : ''}`} ref={palco} data-testid="palco">
        <div className="parede" aria-hidden="true" />
        <div className="janela-parede" aria-hidden="true" />
        <button
          type="button"
          className="quadro-parede"
          aria-label="Quadro de cortiça: abrir o quadro de conexões"
          onClick={abrirQuadro}
        >
          <i style={{ left: 10, top: 10, width: 50, height: 66, transform: 'rotate(-3deg)' }} />
          <i style={{ left: 76, top: 20, width: 50, height: 66, transform: 'rotate(3deg)' }} />
          <i style={{ left: 20, top: 92, width: 60, height: 50 }} />
        </button>
        <Escrivaninha
          caso={caso}
          gavetas={gavetas}
          pastaAberta={mesa.pastaAberta}
          naMesa={(id) => !!mesa.poses[id]}
          dicasAbertas={mesa.dicas}
          lupa={mesa.lupa}
          lampada={mesa.lampada}
          brilham={escaninhosBrilhando}
          balanca={balanca}
          aoUsar={usarEscaninho}
        />
        <div className="tampo" />

        {!mesa.pastaAberta && (
          <button type="button" className="pasta" onClick={abrirPasta} data-testid="pasta">
            <span className="rotulo">
              Caso nº {caso.numero}
              <small>{caso.titulo}</small>
            </span>
            <span className="carimbo">Arquivo {caso.arquivo}</span>
            <span className="convite">Clique para abrir a pasta</span>
          </button>
        )}

        {ampliado && <div className="fundo" onPointerDown={fecharAmpliado} data-testid="fundo" />}

        {naMesa.map((d) => (
          <div
            key={d.id}
            ref={(el) => {
              if (el) elementos.current.set(d.id, el)
              else elementos.current.delete(d.id)
            }}
            className={[
              'papel',
              ampliado === d.id && 'ampliado',
              d.verso && 'tem-verso',
              virados.has(d.id) && 'virado',
              brilhando && efeitos.brilham.has(d.id) && 'brilha',
            ]
              .filter(Boolean)
              .join(' ')}
            data-doc={d.id}
            role="group"
            aria-roledescription="documento"
            tabIndex={0}
            aria-label={
              d.verso
                ? `${d.nome}, ${virados.has(d.id) ? 'verso' : 'frente'}. Enter ou clique duplo para ler; V ou clique direito para virar.`
                : `${d.nome}. Enter ou clique duplo para ler.`
            }
            style={{
              width: d.tamanho[0],
              height: d.tamanho[1],
              zIndex: ampliado === d.id ? 500 : 10 + mesa.pilha.indexOf(d.id),
            }}
            onPointerDown={aoApertar(d.id)}
            onPointerMove={aoMover}
            onPointerUp={aoSoltar}
            onPointerCancel={aoSoltar}
            onDoubleClick={() => {
              if (ampliado === d.id) fecharAmpliado()
              else ampliar(d.id)
            }}
            onContextMenu={(e) => {
              if (!d.verso) return
              e.preventDefault()
              virarPapel(d.id)
            }}
            onKeyDown={(e) => {
              if ((e.key === 'v' || e.key === 'V') && d.verso) return virarPapel(d.id)
              if (e.key !== 'Enter') return
              if (ampliado === d.id) fecharAmpliado()
              else ampliar(d.id)
            }}
          >
            <div className="sombra" />
            {/* O HTML dos documentos vem dos arquivos do próprio repositório. */}
            <div
              className="pg"
              dangerouslySetInnerHTML={{ __html: html[(virados.has(d.id) && d.verso) || d.frente] ?? '' }}
            />
          </div>
        ))}

        {ampliado && mesa.recortes.length < 3 && !selecao && (
          <div className="dica-recorte" style={{ width: cadernoAberto ? BORDA_CADERNO : LARGURA }}>
            <span>Selecione uma frase com o mouse para recortá-la</span>
          </div>
        )}
        {selecao && (
          <div
            className="barra-recorte"
            role="toolbar"
            aria-label="Recortar trecho"
            style={{ left: Math.max(8, Math.min(BORDA_CADERNO - 260, selecao.x - 120)), top: selecao.y }}
            onPointerDown={(e) => e.preventDefault()}
          >
            <button type="button" className="recortar" onClick={recortarSelecao}>
              ✂ Recortar para o caderno
            </button>
            <button
              type="button"
              onClick={() => {
                getSelection()?.removeAllRanges()
                setSelecao(null)
              }}
            >
              Cancelar
            </button>
          </div>
        )}

        <Atmosfera progresso={prazo === null ? 0 : Math.min(1, mesa.gastoMs / prazo)} />
        <div className="janela-caixilho" aria-hidden="true" />

        <Caderno
          caso={caso}
          aberto={cadernoAberto}
          aba={mesa.caderno.aba}
          recortes={mesa.recortes}
          notas={mesa.notas}
          pastaAberta={mesa.pastaAberta}
          usados={usados}
          novo={novoRecorte}
          modoRelatorio={janela === 'relatorio'}
          aoAbrir={mesa.abrirCaderno}
          aoIrParaOrigem={irParaOrigem}
          aoJogarFora={mesa.jogarFora}
          aoEscreverNotas={mesa.escreverNotas}
          aoAbrirQuadro={abrirQuadro}
          aoSoltarNaProva={(recorte, p) => mesa.escolher(p, { recorte })}
          paraPalco={paraPalco}
        />

        <Lampada acesa={temLampada && mesa.lampada && janela === null} paraPalco={paraPalco} palco={palco} />

        <Lupa
          ligada={(mesa.lupa || shift) && janela === null && !(temLampada && mesa.lampada)}
          topo={TAMPO}
          paraPalco={paraPalco}
          palco={palco}
        />

        {ehReferencia(janela) && (
          <>
            <div className="fundo janela" onPointerDown={fecharJanela} />
            <Referencia qual={janela} caso={caso} aoFechar={fecharJanela} />
          </>
        )}

        {prazo !== null && restante !== null && mesa.pastaAberta && (
          <Relogio prazo={prazo} restante={restante} />
        )}

        {janela === 'telegrama' && (
          <>
            <div className="fundo janela" onPointerDown={fecharJanela} />
            <Telegrama
              caso={caso}
              mandado={mesa.telegrama}
              custoMin={prazo === null ? null : CUSTO_TELEGRAMA_MS / 60_000}
              aoMandar={mandarTelegrama}
              aoFechar={fecharJanela}
            />
          </>
        )}

        {janela === 'opcoes' && (
          <>
            <div className="fundo janela" onPointerDown={fecharJanela} />
            <Opcoes temRelogio={caso.tempoLimiteMin !== null} aoFechar={fecharJanela} />
          </>
        )}

        {janela === 'relatorio' && (
          <>
            <div className="fundo janela" onPointerDown={fecharJanela} />
            <Relatorio
              caso={caso}
              solucao={solucao}
              recortes={mesa.recortes}
              escolhas={mesa.escolhas}
              tentativas={mesa.tentativas}
              resultado={mesa.resultado}
              nomeDoc={nomeDoc}
              aoEscolher={mesa.escolher}
              aoEntregar={entregar}
              aoFechar={fecharJanela}
              aoRecomecar={recomecar}
              proximo={casoSeguinte}
              aoProximo={() => casoSeguinte && mesa.iniciarCaso(casoSeguinte.id)}
            />
          </>
        )}

        {janela === 'quadro' && (
          <Quadro
            caso={caso}
            recortes={mesa.recortes}
            fios={mesa.fios}
            posicoes={mesa.noQuadro}
            nomeDoc={nomeDoc}
            aoLigar={(...a: Parameters<typeof mesa.ligarFio>) => {
              mesa.ligarFio(...a)
              som.tocar('carimbo')
            }}
            aoDesfazer={mesa.desfazerFio}
            aoMover={mesa.moverNoQuadro}
            aoFechar={fecharJanela}
            paraPalco={paraPalco}
          />
        )}

        <div className={`aviso-mesa${aviso ? ' ligado' : ''}`} role="status" aria-live="polite">
          {aviso}
        </div>

        <div className="hud">
          <span>
            Clique duplo lê · <kbd>Shift</kbd> lupa
            {temLampada && (
              <>
                {' '}
                · <kbd>L</kbd> lâmpada
              </>
            )}{' '}
            · <kbd>C</kbd> caderno · <kbd>Q</kbd> quadro
          </span>
          <span className="placar" data-testid="placar">
            {caso.dicasGratis ? 'Dicas grátis' : `Relatório: ${100 - desconto}%`}
          </span>
          <button type="button" className="acusar" onClick={abrirRelatorio} disabled={!mesa.pastaAberta}>
            {mesa.resultado ? 'Ver resultado' : 'Fazer acusação'}
          </button>
          <button type="button" onClick={() => setJanela('telegrama')} disabled={!mesa.pastaAberta}>
            Telegrama
          </button>
          <button type="button" onClick={arrumar} disabled={!mesa.pastaAberta}>
            Arrumar
          </button>
          <button type="button" onClick={recomecar}>
            Recomeçar
          </button>
          <button type="button" onClick={() => setJanela('opcoes')}>
            Opções
          </button>
          <button type="button" onClick={() => useTela.getState().ir('menu')}>
            Menu
          </button>
        </div>
      </div>
      {/* Só aparece em tela estreita e em pé (CSS): a mesa de 1280 × 720 fica ilegível assim. */}
      <div className="gire" role="note" aria-label="Vire o aparelho">
        <span className="gire-icone" aria-hidden="true" />
        <p>Vire o aparelho de lado para ver a mesa inteira.</p>
        <button type="button" onClick={() => useTela.getState().ir('menu')}>
          Voltar ao menu
        </button>
      </div>
    </div>
  )
}
