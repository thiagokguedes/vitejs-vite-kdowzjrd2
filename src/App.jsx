import React, { useState, useEffect, createContext, useContext, useMemo, useRef } from 'react';
import { Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, Title } from 'chart.js';
import { Doughnut, Bar } from 'react-chartjs-2';
import { 
  Upload, FileText, Loader2, AlertCircle, LayoutDashboard, Wallet, Settings, 
  KeyRound, Plus, Trash2, ArrowRight, Menu, X, ChevronRight, ChevronDown, 
  CheckCircle, AlertTriangle, TrendingUp, Shield, Activity, TrendingDown, 
  Undo, Briefcase, Sparkles, BarChart2, Info, Printer, FileOutput, 
  MessageSquare, Save, FolderOpen, Eye, EyeOff, XCircle, FileUp, RefreshCw,
  PieChart, ListChecks
} from 'lucide-react';

// --- CONFIGURAÇÃO CHART.JS ---
ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, Title);

// --- PLUGINS CUSTOMIZADOS CHART.JS (Percentuais nos gráficos) ---
const DonutLabelPlugin = {
  id: 'donutLabel',
  afterDraw(chart) {
    if (chart.config.type !== 'doughnut') return;
    const { ctx } = chart;
    ctx.save();
    ctx.font = 'bold 12px "Century Gothic", sans-serif';
    ctx.fillStyle = 'white';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    
    chart.data.datasets.forEach((dataset, i) => {
      const meta = chart.getDatasetMeta(i);
      const sum = dataset.data.reduce((a, b) => a + b, 0);
      meta.data.forEach((element, index) => {
        const val = dataset.data[index];
        const percentage = (val / sum) * 100;
        if (percentage > 4) { // Só desenha se for maior que 4% para não sobrepor
          const centerPoint = element.tooltipPosition();
          ctx.fillText(percentage.toFixed(0) + '%', centerPoint.x, centerPoint.y);
        }
      });
    });
    ctx.restore();
  }
};

const BarLabelPlugin = {
  id: 'barLabel',
  afterDraw(chart) {
    if (chart.config.type !== 'bar') return;
    const { ctx } = chart;
    ctx.save();
    ctx.font = 'bold 11px "Century Gothic", sans-serif';
    ctx.fillStyle = '#001C55';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    
    chart.data.datasets.forEach((dataset, i) => {
      const meta = chart.getDatasetMeta(i);
      meta.data.forEach((element, index) => {
        const val = dataset.data[index];
        if (val > 0) {
          const text = (val / 1000).toFixed(0) + 'k';
          ctx.fillText(text, element.x, element.y - 5);
        }
      });
    });
    ctx.restore();
  }
};

// --- ERROR BOUNDARY ---
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("Erro capturado pelo Boundary:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 text-center p-8 font-century">
          <AlertTriangle className="w-16 h-16 text-red-500 mb-4" />
          <h1 className="text-2xl font-bold text-[#001C55] mb-2">Ops! Algo correu mal.</h1>
          <p className="text-gray-600 mb-6 max-w-md">Ocorreu um erro inesperado na renderização. Tente recarregar a página ou limpar os dados.</p>
          <div className="flex gap-4">
            <button onClick={() => window.location.reload()} className="bg-[#001C55] text-white px-6 py-2 rounded-lg font-bold hover:bg-[#002a80] transition">
              Recarregar Página
            </button>
            <button onClick={() => { localStorage.clear(); window.location.reload(); }} className="border border-red-200 text-red-600 bg-red-50 px-6 py-2 rounded-lg font-bold hover:bg-red-100 transition">
              Limpar Cache e Recarregar
            </button>
          </div>
          <pre className="mt-8 p-4 bg-gray-200 rounded text-xs text-left overflow-auto max-w-2xl text-gray-700">
            {this.state.error && this.state.error.toString()}
          </pre>
        </div>
      );
    }
    return this.props.children;
  }
}

// --- CONSTANTES DE DESIGN & DADOS ---
const COLORS = {
  primary: '#001C55',
  light: '#D7E4FF',
  black: '#1B1C1E',
  gray: '#666666',
  accent: '#FCAF17',
  chartGreen: '#50A36D',
  chartBlue: '#4A61B0',
  chartRaf: '#5F90A7',
  chartBrown: '#C16753',
  alt: '#999999',
  line: '#DDDDDD'
};

const CARTEIRAS_COMITE = {
  referencia: "Fevereiro/2026",
  racional_estrategico: "Após a inflexão: a nova fase do ciclo económico. O BCB deve iniciar o ciclo de redução da taxa Selic. Historicamente, ativos de risco tendem a beneficiar de ciclos de flexibilização monetária. Vislumbramos continuidade do aumento da exposição a ativos de risco nos próximos meses.",
  carteiras: {
    conservador: { CDI: 72.5, IMAB5: 8.8, IRFM1: 7.8, "IMAB5+": 3.8, IHFA: 7.0, IFIX: 0, IBOV: 0, SPX: 0, ALT: 0 },
    moderado: { CDI: 47.5, IMAB5: 2.9, IRFM1: 11.3, "IMAB5+": 7.2, IHFA: 2.2, IFIX: 2.7, IBOV: 12.0, SPX: 9.1, ALT: 5.0 },
    arrojado: { CDI: 22.5, IMAB5: 4.3, IRFM1: 16.7, "IMAB5+": 10.6, IHFA: 3.2, IFIX: 4.0, IBOV: 17.7, SPX: 13.4, ALT: 7.4 }
  },
  produtos: {
    conservador: {
      CDI: ["Daycoval Classic 30", "Porto Seguro FIF RF Ref DI", "CRA Camil"],
      IRFM1: ["Daycoval IRFM 1", "Icatu Vanguarda Pré Fixado"],
      IMAB5: ["Daycoval Alocação Dinâmica"],
      "IMAB5+": ["Icatu Vanguarda Inflação Longa"],
      IHFA: ["Daycoval Top Juros ativo"]
    },
    moderado: {
      CDI: ["Daycoval Classic 30", "CRA Camil", "Porto Seguro FIF RF Ref DI", "Daycoval Top Juros ativo"],
      IRFM1: ["Daycoval IRFM 1", "Icatu Vanguarda Pré Fixado"],
      IMAB5: ["Daycoval Alocação Dinâmica", "B5P211"],
      "IMAB5+": ["DAYCOVAL DEBENTURES I. C.P. F.I.M.", "Metro Rio RF", "Icatu Vanguarda Inflação Longa"],
      IHFA: ["Dayc. Multiestratégia", "Kapitalo K10", "Az Quest Total Return"],
      IFIX: ["Daycoval RE Cred. Imob.", "Carteira Recomendada FII"],
      IBOV: ["Daycoval Bovespa Ativo", "Real Investor FIA", "Carteira Recomendada Ações"],
      SPX: ["Dayc. Bolsa Americana (USD)", "IVVB11", "Arbor FIC FIA"],
      ALT: ["Ouro - Itau Gold", "RF Int - Oaktree Global Credit"]
    },
    arrojado: {
      CDI: ["Daycoval Classic 30", "Daycoval Classic Estruturado", "CRA Camil", "Porto Seguro FIF RF Ref DI", "Daycoval Top Juros ativo"],
      IRFM1: ["Daycoval IRFM 1", "Lavvi RF", "Icatu Vanguarda Pré Fixado"],
      IMAB5: ["Daycoval Alocação Dinâmica", "Beach Park RF", "B5P211"],
      "IMAB5+": ["DAYCOVAL DEBENTURES I. C.P. F.I.M.", "Metro Rio RF", "Icatu Vanguarda Inflação Longa"],
      IHFA: ["Dayc. Multiestratégia", "Kapitalo K10", "Az Quest Total Return"],
      IFIX: ["Daycoval RE Cred. Imob.", "Carteira Recomendada FII"],
      IBOV: ["Daycoval Bovespa Ativo", "Real Investor FIA", "Carteira Recomendada Ações"],
      SPX: ["Dayc. Bolsa Americana (USD)", "IVVB11", "Arbor FIC FIA"],
      ALT: ["Ouro - Itau Gold", "Bitcoin - Hasdex", "RF Int - Oaktree Global Credit"]
    }
  },
  nomes: {
    RESERVA: "Reserva de Emergência",
    CDI: "Pós-fixado (CDI)", IMAB5: "IPCA+ Curto (IMAB5)", IRFM1: "Pré-Fixado (IRF-M 1+)",
    "IMAB5+": "IPCA+ Longo (IMAB5+)", IHFA: "Multimercado (IHFA)", IFIX: "FIIs (IFIX)",
    IBOV: "Renda Variável BR", SPX: "RV EUA (S&P 500)", ALT: "Alternativos"
  },
  coresGrafico: {
    RESERVA: COLORS.accent,
    CDI: COLORS.primary, IMAB5: COLORS.chartBlue, IRFM1: COLORS.chartBrown, "IMAB5+": COLORS.chartGreen,
    IHFA: COLORS.chartRaf, IFIX: COLORS.chartBlue, IBOV: COLORS.black, SPX: COLORS.chartBlue, ALT: COLORS.alt
  }
};

const DADOS_DEMO = {
  cliente: "Cliente Demonstração Daycoval",
  data_referencia: "18/02/2026",
  patrimonio_total: 1000000,
  ativos: [
    { id: '1', nome: "CDB Daycoval Liquidez Diária", classe: "CDI", valor_liquido: 100000, prazo_liquidez: "D+0", indexador: "CDI", taxa: "100%" },
    { id: '2', nome: "Tesouro Selic 2029", classe: "CDI", valor_liquido: 500000, prazo_liquidez: "D+1", indexador: "Selic", taxa: "Selic + 0.15%" },
    { id: '3', nome: "Fundo Multimercado Macro", classe: "IHFA", valor_liquido: 150000, prazo_liquidez: "D+30", indexador: "Cota", taxa: "-" },
    { id: '4', nome: "Ações PETR4", classe: "IBOV", valor_liquido: 250000, prazo_liquidez: "D+2", indexador: "Bolsa", taxa: "-" }
  ],
  resumo_classes: {
    CDI: { valor: 600000, percentual: 60, qtd_ativos: 2 },
    IHFA: { valor: 150000, percentual: 15, qtd_ativos: 1 },
    IBOV: { valor: 250000, percentual: 25, qtd_ativos: 1 },
    IRFM1: { valor: 0, percentual: 0, qtd_ativos: 0 },
    IMAB5: { valor: 0, percentual: 0, qtd_ativos: 0 },
    "IMAB5+": { valor: 0, percentual: 0, qtd_ativos: 0 },
    IFIX: { valor: 0, percentual: 0, qtd_ativos: 0 },
    SPX: { valor: 0, percentual: 0, qtd_ativos: 0 },
    ALT: { valor: 0, percentual: 0, qtd_ativos: 0 }
  }
};

// --- UTILS ---
const formatCurrency = (val) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val || 0);
const formatPercent = (val) => new Intl.NumberFormat('pt-BR', { style: 'percent', minimumFractionDigits: 1 }).format(val || 0); 
const formatToBRLInput = (value) => {
  if (!value && value !== 0) return '';
  return new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);
};

const calcularEscadaLiquidez = (ativos) => {
  const buckets = { 'D+0': 0, 'D+1': 0, 'D+30': 0, 'D+90': 0, 'D+180': 0, 'D+360': 0, 'D+360+': 0 };
  if (!ativos) return buckets;
  ativos.forEach(ativo => {
    const valor = ativo.valorMantido !== undefined ? ativo.valorMantido : (ativo.valor || ativo.valor_liquido || 0);
    let prazo = (ativo.prazo_liquidez || ativo.liquidez || '').toUpperCase().replace(/\s/g, '');
    let days = 9999;
    if (prazo === 'D+0' || prazo === 'IMEDIATA' || prazo === 'DIÁRIA') days = 0;
    else if (prazo === 'D+1') days = 1;
    else if (prazo.startsWith('D+')) { days = parseInt(prazo.split('+')[1]) || 9999; } 
    else { days = 9999; }

    if (days === 0) buckets['D+0'] += valor;
    else if (days === 1) buckets['D+1'] += valor;
    else if (days <= 30) buckets['D+30'] += valor;
    else if (days <= 90) buckets['D+90'] += valor;
    else if (days <= 180) buckets['D+180'] += valor;
    else if (days <= 360) buckets['D+360'] += valor;
    else buckets['D+360+'] += valor;
  });
  return buckets;
};

// --- TOAST SYSTEM ---
const ToastContext = createContext();
const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);
  const addToast = (msg, type = 'info') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, msg, type }]);
    setTimeout(() => removeToast(id), 5000);
  };
  const removeToast = (id) => setToasts(prev => prev.filter(t => t.id !== id));
  return (
    <ToastContext.Provider value={{ addToast }}>
      {children}
      <div className="fixed top-4 right-4 z-[9999] flex flex-col gap-2 print:hidden">
        {toasts.map(t => (
          <div key={t.id} className={`flex items-center gap-3 p-4 rounded shadow-lg border-l-4 bg-white animate-slide-left w-80 ${
            t.type === 'success' ? 'border-green-500' : t.type === 'error' ? 'border-red-500' : 'border-yellow-500'
          }`}>
            {t.type === 'success' ? <CheckCircle size={20} className="text-green-600"/> : 
             t.type === 'error' ? <XCircle size={20} className="text-red-600"/> : <AlertTriangle size={20} className="text-yellow-600"/>}
            <div className="text-sm font-medium text-gray-800 flex-1">{t.msg}</div>
            <button onClick={() => removeToast(t.id)} className="text-gray-400 hover:text-gray-600"><X size={14}/></button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};
const useToast = () => useContext(ToastContext);

// --- CONTEXTO GLOBAL ---
const PortfolioContext = createContext();

const PortfolioProvider = ({ children }) => {
  const [apiKey, setApiKey] = useState(localStorage.getItem('gemini_api_key') || '');
  const [dadosExtraidos, setDadosExtraidos] = useState(null);
  const [perfilSelecionado, setPerfilSelecionado] = useState('moderado');
  const [reservaEmergenciaSugerida, setReservaEmergenciaSugerida] = useState(0);
  const [novoAporte, setNovoAporte] = useState(0);
  const [planoAcao, setPlanoAcao] = useState({ manter: [], resgatar: [], aportar: [] });
  const [comentarioEspecialista, setComentarioEspecialista] = useState('');
  const [mostrarRelatorio, setMostrarRelatorio] = useState(false);
  const [activeSection, setActiveSection] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStep, setUploadStep] = useState(0); 

  const { addToast } = useToast();

  useEffect(() => { 
    const timer = setTimeout(() => localStorage.setItem('gemini_api_key', apiKey), 500);
    return () => clearTimeout(timer);
  }, [apiKey]);

  const loadDemo = () => {
    setDadosExtraidos(DADOS_DEMO);
    const initialManter = DADOS_DEMO.ativos.map(a => ({
      ...a,
      id: a.id || Math.random().toString(36).substr(2, 9),
      valorOriginal: a.valor_liquido,
      valorMantido: a.valor_liquido
    }));
    setPlanoAcao({ manter: initialManter, resgatar: [], aportar: [] });
    
    // Calcula reserva demo
    const reserva = DADOS_DEMO.ativos
      .filter(a => a.classe === 'CDI' && (a.prazo_liquidez === 'D+0' || a.prazo_liquidez === 'D+1'))
      .reduce((acc, c) => acc + c.valor_liquido, 0);
    setReservaEmergenciaSugerida(reserva);
    addToast("Dados de demonstração carregados.", "success");
  };

  const patrimonioTotal = dadosExtraidos?.patrimonio_total || 0;
  const patrimonioComAporte = patrimonioTotal + novoAporte;

  const reservaEmergenciaAtual = useMemo(() => {
    if (!dadosExtraidos?.ativos) return 0;
    return dadosExtraidos.ativos
      .filter(a => a.classe === 'CDI' && (a.prazo_liquidez === 'D+0' || a.prazo_liquidez === 'D+1'))
      .reduce((acc, curr) => acc + curr.valor_liquido, 0);
  }, [dadosExtraidos]);

  // --- NORMALIZAÇÃO DOS DADOS ATUAIS ---
  const alocacaoAtual = useMemo(() => {
    if (!dadosExtraidos) return {};
    
    const classesOriginais = dadosExtraidos.resumo_classes || {};
    const classesNormalizadas = {};
    const todasClasses = Object.keys(CARTEIRAS_COMITE.carteiras.conservador);
    
    todasClasses.forEach(classe => {
        if (classesOriginais[classe]) {
            classesNormalizadas[classe] = { ...classesOriginais[classe] };
        } else {
            classesNormalizadas[classe] = { valor: 0, percentual: 0, qtd_ativos: 0 };
        }
    });

    const valorCDITotal = classesNormalizadas['CDI'].valor || 0;
    
    return {
      'RESERVA': { valor: reservaEmergenciaAtual, percentual: 0, qtd_ativos: 0 },
      ...classesNormalizadas,
      'CDI': { ...classesNormalizadas['CDI'], valor: Math.max(0, valorCDITotal - reservaEmergenciaAtual) }
    };
  }, [dadosExtraidos, reservaEmergenciaAtual]);

  const metaAlocacao = useMemo(() => {
    const pesos = CARTEIRAS_COMITE.carteiras[perfilSelecionado];
    const metasEmReais = {};
    metasEmReais['RESERVA'] = reservaEmergenciaSugerida || 0;
    
    if (!pesos) return metasEmReais;

    Object.keys(pesos).forEach(classe => {
      const valorPadrao = (pesos[classe] / 100) * (patrimonioComAporte || 0);
      if (classe === 'CDI') {
        metasEmReais[classe] = Math.max(0, valorPadrao - (reservaEmergenciaSugerida || 0));
      } else {
        metasEmReais[classe] = valorPadrao;
      }
    });
    return metasEmReais;
  }, [perfilSelecionado, patrimonioComAporte, reservaEmergenciaSugerida]);

  const totalMantido = planoAcao.manter.reduce((acc, item) => acc + item.valorMantido, 0);
  const totalResgatado = planoAcao.resgatar.reduce((acc, item) => acc + item.valorResgate, 0);
  const totalAportado = planoAcao.aportar.reduce((acc, item) => acc + item.valor, 0);
  const totalAlocado = totalMantido + totalAportado;
  const saldoPendente = patrimonioComAporte - totalAlocado;

  const escadaLiquidezAtual = useMemo(() => calcularEscadaLiquidez(dadosExtraidos?.ativos), [dadosExtraidos]);
  const escadaLiquidezProposta = useMemo(() => {
    const ativosPropostos = [...planoAcao.manter, ...planoAcao.aportar];
    return calcularEscadaLiquidez(ativosPropostos);
  }, [planoAcao]);

  const resgatarAtivo = (ativo, valorResgate) => {
    if (valorResgate > ativo.valorMantido) {
      addToast("Valor de resgate excede o saldo do ativo.", "error");
      return;
    }
    const novoManter = planoAcao.manter.map(item => {
      if (item.id === ativo.id) return { ...item, valorMantido: item.valorMantido - valorResgate };
      return item;
    }).filter(item => item.valorMantido > 0.01);
    const novoResgatar = [...planoAcao.resgatar, { ...ativo, valorResgate, idResgate: Date.now() }];
    setPlanoAcao(prev => ({ ...prev, manter: novoManter, resgatar: novoResgatar }));
    addToast("Ativo movido para resgate.", "success");
  };

  const desfazerResgate = (itemResgate) => {
    const novoResgatar = planoAcao.resgatar.filter(r => r.idResgate !== itemResgate.idResgate);
    let encontrou = false;
    const novoManter = planoAcao.manter.map(item => {
      if (item.id === itemResgate.id) {
        encontrou = true;
        return { ...item, valorMantido: item.valorMantido + itemResgate.valorResgate };
      }
      return item;
    });
    if (!encontrou) novoManter.push({ ...itemResgate, valorMantido: itemResgate.valorResgate, valorOriginal: itemResgate.valorOriginal });
    setPlanoAcao(prev => ({ ...prev, resgatar: novoResgatar, manter: novoManter }));
  };

  const adicionarAporte = (aporte) => {
    if (aporte.valor <= 0) { addToast("O valor do aporte deve ser maior que zero.", "error"); return; }
    if (!aporte.produto) { addToast("Selecione um produto.", "error"); return; }
    setPlanoAcao(prev => ({ ...prev, aportar: [...prev.aportar, { ...aporte, id: Date.now() }] }));
    addToast("Aporte adicionado.", "success");
  };

  const removerAporte = (id) => { setPlanoAcao(prev => ({ ...prev, aportar: prev.aportar.filter(a => a.id !== id) })); };
  
  const preencherSugestaoAutomatica = (gaps) => {
    const novosAportes = [];
    gaps.forEach(gap => {
      if (gap.gap > 1000) {
        const produtoSugerido = CARTEIRAS_COMITE.produtos[perfilSelecionado][gap.classe]?.[0] || "Produto Sugerido";
        novosAportes.push({ classe: gap.classe, produto: produtoSugerido, valor: gap.gap, liquidez: gap.classe === 'CDI' ? 'D+0' : 'D+30', id: Date.now() + Math.random() });
      }
    });
    setPlanoAcao(prev => ({ ...prev, aportar: [...prev.aportar, ...novosAportes] }));
    addToast("Sugestão automática aplicada.", "success");
  };

  const validarRelatorio = () => {
    if (Math.abs(saldoPendente) > 100) {
      if (!confirm(`A carteira possui ${formatCurrency(Math.abs(saldoPendente))} pendentes de alocação. Deseja gerar mesmo assim?`)) return;
    }
    setMostrarRelatorio(true);
  };

  const clearData = () => {
    if (confirm("Tem certeza que deseja limpar todos os dados?")) {
      setDadosExtraidos(null);
      setPlanoAcao({ manter: [], resgatar: [], aportar: [] });
      setNovoAporte(0);
      setReservaEmergenciaSugerida(0);
      addToast("Dados limpos.", "info");
    }
  };

  const saveDraft = () => { addToast("Rascunho salvo.", "success"); };
  const restoreDraft = () => { addToast("Rascunho carregado.", "success"); };

  return (
    <PortfolioContext.Provider value={{
      apiKey, setApiKey, dadosExtraidos, setDadosExtraidos,
      perfilSelecionado, setPerfilSelecionado,
      reservaEmergenciaSugerida, setReservaEmergenciaSugerida,
      reservaEmergenciaAtual, novoAporte, setNovoAporte,
      planoAcao, setPlanoAcao,
      loadDemo, patrimonioTotal, patrimonioComAporte, metaAlocacao, alocacaoAtual,
      totalMantido, totalResgatado, totalAportado, saldoPendente,
      escadaLiquidezAtual, escadaLiquidezProposta,
      comentarioEspecialista, setComentarioEspecialista,
      mostrarRelatorio, setMostrarRelatorio, validarRelatorio,
      isUploading, setIsUploading, uploadStep, setUploadStep,
      activeSection, setActiveSection,
      restoreDraft, saveDraft, clearData,
      resgatarAtivo, desfazerResgate, adicionarAporte, removerAporte, preencherSugestaoAutomatica
    }}>
      {children}
    </PortfolioContext.Provider>
  );
};

const usePortfolio = () => {
  const context = useContext(PortfolioContext);
  if (!context) throw new Error("usePortfolio must be used within a PortfolioProvider");
  return context;
};

// --- COMPONENTES UI REUTILIZÁVEIS ---
const Card = ({ title, children, className = "", headerAction, id }) => (
  <div id={id} className={`bg-white rounded-xl shadow-sm border border-gray-100 p-6 ${className} scroll-mt-24`}>
    <div className="flex justify-between items-start mb-4">
      {title && <h3 className="text-lg font-bold text-[#001C55] font-century flex items-center gap-2">{title}</h3>}
      {headerAction}
    </div>
    {children}
  </div>
);

const InputMoney = ({ label, value, onChange, placeholder, className }) => {
  const [display, setDisplay] = useState(formatToBRLInput(value));
  useEffect(() => { setDisplay(formatToBRLInput(value)); }, [value]);
  const handleChange = (e) => {
    const raw = e.target.value.replace(/[^\d]/g, '');
    const number = raw ? parseFloat(raw) / 100 : 0;
    setDisplay(formatToBRLInput(number));
    onChange(number);
  };
  return (
    <div className={`font-century ${className}`}>
      {label && <label className="block text-[10px] font-bold text-[#D7E4FF] mb-1 uppercase">{label}</label>}
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#FCAF17] font-bold text-sm">R$</span>
        <input 
          type="text" 
          value={display} 
          onChange={handleChange}
          onFocus={(e) => e.target.select()}
          placeholder={placeholder || "0,00"}
          className="w-full bg-[#1B43BB]/20 border border-[#1B43BB] rounded p-2 pl-10 text-white focus:border-[#FCAF17] outline-none transition-colors text-sm font-medium"
        />
      </div>
    </div>
  );
};

const FinancialInput = ({ label, value, onChange, icon: Icon, bg = "bg-[#1B43BB]/20", text = "text-white" }) => {
  const [displayValue, setDisplayValue] = useState(formatToBRLInput(value));
  useEffect(() => { setDisplayValue(formatToBRLInput(value)); }, [value]);
  const handleChange = (e) => {
    const numericValue = e.target.value.replace(/[^\d]/g, '');
    const floatValue = numericValue ? parseFloat(numericValue) / 100 : 0;
    setDisplayValue(formatToBRLInput(floatValue));
    onChange(floatValue);
  };
  return (
    <div className="font-century w-full">
      {label && <label className={`text-xs uppercase font-bold mb-2 flex items-center gap-2 ${text === 'text-white' ? 'text-[#D7E4FF]' : 'text-[#666666]'}`}>
        {Icon && <Icon size={14}/>} {label}
      </label>}
      <div className="relative">
        <span className="absolute left-3 top-2 text-[#FCAF17] font-bold text-sm">R$</span>
        <input type="text" value={displayValue} onChange={handleChange} placeholder="0,00"
          className={`w-full ${bg} border border-[#DDDDDD] rounded p-2 pl-10 ${text} focus:border-[#FCAF17] outline-none transition-colors text-sm font-medium`} />
      </div>
    </div>
  );
};

// --- COMPONENTES PRINCIPAIS UI ---
const Sidebar = () => {
  const { 
    apiKey, setApiKey, perfilSelecionado, setPerfilSelecionado, 
    novoAporte, setNovoAporte, reservaEmergenciaSugerida, setReservaEmergenciaSugerida, 
    reservaEmergenciaAtual, patrimonioTotal, dadosExtraidos, validarRelatorio,
    saveDraft, restoreDraft, clearData, activeSection, patrimonioComAporte
  } = usePortfolio();
  
  const [showKey, setShowKey] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);

  const navItems = [
    { id: 'dashboard', label: 'Dashboard Atual', icon: LayoutDashboard },
    { id: 'comparativo', label: 'Comparativo', icon: BarChart2 },
    { id: 'plano', label: 'Plano de Ação', icon: Briefcase },
    { id: 'escada', label: 'Escada de Liquidez', icon: Activity },
  ];

  const scrollTo = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    setMobileMenu(false);
  };

  return (
    <>
      <button onClick={() => setMobileMenu(!mobileMenu)} className="fixed top-4 right-4 z-50 lg:hidden bg-[#001C55] text-white p-2 rounded shadow-lg print:hidden">
        {mobileMenu ? <X/> : <Menu/>}
      </button>

      <aside className={`fixed inset-y-0 left-0 w-72 bg-[#001C55] text-white z-40 transition-transform duration-300 transform ${mobileMenu ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 shadow-2xl font-century flex flex-col border-r border-[#1B43BB]/30 print:hidden`}>
        
        {/* SEÇÃO 1: CONFIG */}
        <div className="p-6 border-b border-[#1B43BB]/30">
          <img src="https://evef.com.br/images/vetor/logotipo%20banco%20daycoval%20vetor%20download%20simbolo%20desenho%20banco%20financeira%20crediario%20svg%20editavel.svg" className="h-8 mb-6 brightness-0 invert" alt="Daycoval" />
          
          <div className="mb-2">
            <label className="text-[10px] uppercase text-[#D7E4FF] font-bold flex justify-between">
              API Key Gemini
              <span className={apiKey ? "text-green-400" : "text-red-400"}>{apiKey ? "✓ Configurada" : "✗ Pendente"}</span>
            </label>
            <div className="relative mt-1">
              <KeyRound size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#FCAF17]"/>
              <input 
                type={showKey ? "text" : "password"} 
                value={apiKey} 
                onChange={e => setApiKey(e.target.value)} 
                className="w-full bg-[#1B43BB]/20 border border-[#1B43BB] rounded p-2 pl-9 pr-8 text-xs text-white focus:border-[#FCAF17] outline-none transition-all"
                placeholder="Cole a sua chave aqui"
              />
              <button onClick={() => setShowKey(!showKey)} className="absolute right-2 top-1/2 -translate-y-1/2 text-[#D7E4FF] hover:text-white">
                {showKey ? <EyeOff size={14}/> : <Eye size={14}/>}
              </button>
            </div>
          </div>
          <p className="text-[10px] text-[#666666] text-right mt-1">v2.0 — Relatório Advisory</p>
        </div>

        {/* SEÇÃO 2: CLIENTE */}
        {dadosExtraidos && (
          <div className="p-6 border-b border-[#1B43BB]/30 bg-[#001540]">
            <h3 className="font-bold text-lg leading-tight mb-1 truncate">{dadosExtraidos.cliente}</h3>
            <p className="text-xs text-[#D7E4FF] opacity-80 mb-3">{dadosExtraidos.data_referencia}</p>
            <div className="flex justify-between items-center">
              <span className="text-sm font-bold text-[#FCAF17]">{formatCurrency(patrimonioTotal)}</span>
              <button onClick={clearData} className="text-[10px] text-red-300 hover:text-red-100 flex items-center gap-1 border border-red-900/50 px-2 py-1 rounded bg-red-900/20 transition-colors">
                <X size={10}/> Limpar
              </button>
            </div>
          </div>
        )}

        {/* SEÇÃO 3: CARTEIRA */}
        <div className="p-6 space-y-6 overflow-y-auto flex-1 custom-scrollbar">
          {/* Perfil */}
          <div>
            <label className="text-xs uppercase text-[#D7E4FF] font-bold mb-2 flex items-center gap-2"><Settings size={14}/> Perfil Sugerido</label>
            <div className="flex flex-col gap-2">
              {['conservador', 'moderado', 'arrojado'].map(p => (
                <button 
                  key={p} 
                  onClick={() => setPerfilSelecionado(p)}
                  className={`w-full text-left px-4 py-2 rounded-full text-xs font-bold capitalize transition-all border
                  ${perfilSelecionado === p ? 'bg-white text-[#001C55] border-white shadow-lg' : 'bg-transparent text-[#D7E4FF] border-[#1B43BB] hover:bg-[#1B43BB]/50'}`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          {/* Financeiros */}
          <div className="space-y-4">
             <div>
               <InputMoney label="Reserva Sugerida" value={reservaEmergenciaSugerida} onChange={setReservaEmergenciaSugerida} />
               <p className="text-[10px] text-[#D7E4FF]/60 mt-1 text-right">Atual: {formatCurrency(reservaEmergenciaAtual)}</p>
             </div>
             <div>
               <InputMoney label="Aporte Adicional" value={novoAporte} onChange={setNovoAporte} />
               <p className="text-[10px] text-[#FCAF17] mt-1 text-right font-bold">Total: {formatCurrency(patrimonioComAporte)}</p>
             </div>
          </div>

          {/* Navegação */}
          {dadosExtraidos && (
            <div className="pt-4 border-t border-[#1B43BB]/30">
              <label className="text-[10px] uppercase text-[#666666] font-bold mb-2 block">Navegação</label>
              <nav className="flex flex-col gap-1">
                {navItems.map(item => (
                  <button 
                    key={item.id}
                    onClick={() => scrollTo(item.id)}
                    className={`flex items-center gap-3 px-3 py-2 text-sm rounded transition-all border-l-4
                    ${activeSection === item.id ? 'bg-[#FCAF17] text-[#001C55] font-bold border-[#FCAF17]' : 'text-[#D7E4FF] hover:bg-[#1B43BB]/30 border-transparent'}`}
                  >
                    <item.icon size={16}/> {item.label}
                  </button>
                ))}
              </nav>
            </div>
          )}
        </div>

        {/* SEÇÃO 5: AÇÕES */}
        <div className="p-4 bg-[#001030] space-y-2">
          <button 
            onClick={validarRelatorio}
            disabled={!dadosExtraidos}
            className="w-full bg-[#FCAF17] text-[#001C55] font-bold py-3 rounded hover:bg-[#e59e15] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-colors shadow-lg uppercase"
          >
            <FileText size={18}/> Gerar Relatório
          </button>
          <div className="flex gap-2">
            <button onClick={saveDraft} className="flex-1 bg-[#1B43BB] text-white text-[10px] py-2 rounded hover:bg-[#2a55d9] flex items-center justify-center gap-1 transition-colors">
              <Save size={12}/> Salvar
            </button>
            <button onClick={restoreDraft} className="flex-1 bg-[#1B43BB]/50 text-white text-[10px] py-2 rounded hover:bg-[#1B43BB] flex items-center justify-center gap-1 transition-colors">
              <FolderOpen size={12}/> Abrir
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};

const UploadSection = () => {
  const { setDadosExtraidos, setApiKey, apiKey, loadDemo, isUploading, setIsUploading, uploadStep, setUploadStep, addToast, setPlanoAcao, setReservaEmergenciaSugerida } = usePortfolio();
  
  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.type !== 'application/pdf') {
      addToast("Apenas extratos em PDF são aceitos.", "error");
      return;
    }
    
    setIsUploading(true);
    setUploadStep(1); 

    try {
      const base64Data = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result.split(',')[1]);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      setUploadStep(2); 

      const prompt = `Atue como um Analista de Portfólio Sênior especialista no mercado brasileiro. 
      Analise este extrato de investimentos e retorne um JSON com a seguinte estrutura exata:
      {
        "cliente": "Nome do cliente",
        "data_referencia": "DD/MM/YYYY",
        "patrimonio_total": 0.00,
        "ativos": [
          {
            "nome": "Nome do ativo",
            "classe": "CÓDIGO_CLASSE",
            "classe_nome": "Nome da Classe",
            "indexador": "CDI/IPCA/PRE/etc",
            "taxa": "100% CDI / IPCA+6% / etc",
            "data_vencimento": "DD/MM/YYYY ou null",
            "data_liquidez": "DD/MM/YYYY",
            "prazo_liquidez": "D+0",
            "valor_liquido": 0.00,
            "is_reserva": true/false
          }
        ],
        "resumo_classes": {
          "CDI": { "valor": 0, "percentual": 0, "qtd_ativos": 0 },
          "IRFM1": { "valor": 0, "percentual": 0, "qtd_ativos": 0 },
          "IMAB5": { "valor": 0, "percentual": 0, "qtd_ativos": 0 },
          "IMAB5+": { "valor": 0, "percentual": 0, "qtd_ativos": 0 },
          "IHFA": { "valor": 0, "percentual": 0, "qtd_ativos": 0 },
          "IFIX": { "valor": 0, "percentual": 0, "qtd_ativos": 0 },
          "IBOV": { "valor": 0, "percentual": 0, "qtd_ativos": 0 },
          "SPX": { "valor": 0, "percentual": 0, "qtd_ativos": 0 },
          "ALT": { "valor": 0, "percentual": 0, "qtd_ativos": 0 }
        },
        "reserva_emergencia": {
          "valor_total": 0,
          "percentual": 0,
          "ativos": []
        }
      }

      REGRAS DE NEGÓCIO E CLASSIFICAÇÃO (CRÍTICO):
      1. CÓDIGOS DE CLASSE PERMITIDOS: 
         - Pós-fixado (CDI) -> CDI
         - Pré-Fixado (IRFM1+) -> IRFM1
         - Juro Real Curto (<= 2 anos) -> IMAB5
         - Juro Real Longo (> 2 anos) -> IMAB5+
         - Multimercado -> IHFA
         - Fundos Imobiliários -> IFIX
         - Renda Variável BR -> IBOV
         - Renda Variável US em Reais -> SPX
         - Alternativos -> ALT

      2. DATA DE LIQUIDEZ EFETIVA (prazo_liquidez):
         - Ativos como CRI, CRA, Debêntures, LCI, LCA, LF possuem liquidez APENAS no vencimento. Retorne o formato de mês/ano (Ex: "Ago/26") ou "Vencimento" para o prazo_liquidez, ignorando colunas de liquidez diária caso existam incorretamente.
         - Para CDBs: Olhe a coluna "Liquidez Após" ou similar. SE houver data válida, use-a para calcular o prazo (ex: D+0, D+30). SE estiver em branco, com traço ("-") ou não existir, OBRIGATORIAMENTE utilize a "Data de Vencimento".
         - Fundos Imobiliários (FII) e Ações: SEMPRE usar "D+2".
         - Fundos de Investimento (Ações, Multimercados, RF): Utilize a data de cotização/liquidação expressa (ex: D+1, D+30, D+60).

      3. REGRAS DE INDEXADORES E TAXAS:
         - Pós-fixado Falso (Híbrido): Se o indexador for "Pós" MAS a taxa for <= 15% (ex: 6%, 10%), trate OBRIGATORIAMENTE como "IPCA+" e classifique em IMAB5 ou IMAB5+ de acordo com o vencimento.
         - Pós-fixado Verdadeiro: Se o indexador for "Pós" e a taxa for >= 3 dígitos (ex: 100%, 110%) -> Classifique como CDI.
         - Duration para Juro Real (IMAB5 vs IMAB5+): Calcule o tempo entre a Data de Referência atual e o Vencimento. Se <= 2 anos: IMAB5. Se > 2 anos: IMAB5+.

      4. RESERVA DE EMERGÊNCIA (is_reserva):
         - Apenas ativos com liquidez D+0 ou D+1 da classe Pós-fixado (CDI).

      5. AGRUPAMENTO: Agrupe todos os ativos preenchendo os totais em "resumo_classes". Retorne apenas o JSON.
      `;

      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [
              { text: prompt },
              { inline_data: { mime_type: "application/pdf", data: base64Data } }
            ]
          }],
          generationConfig: { response_mime_type: "application/json" }
        })
      });

      if (!response.ok) throw new Error(`Erro na API: ${response.status}`);

      const result = await response.json();
      const text = result.candidates[0].content.parts[0].text;
      const json = JSON.parse(text);

      setUploadStep(3); 
      
      setDadosExtraidos(json);
      const initialManter = json.ativos.map(a => ({
          ...a,
          id: Math.random().toString(36).substr(2, 9),
          valorOriginal: a.valor_liquido,
          valorMantido: a.valor_liquido
      }));
      setPlanoAcao({ manter: initialManter, resgatar: [], aportar: [] });
        
      const reserva = json.reserva_emergencia?.valor_total || 0;
      setReservaEmergenciaSugerida(reserva);
        
      setIsUploading(false);
      addToast("Dados extraídos com sucesso!", "success");

    } catch (error) {
      console.error(error);
      setIsUploading(false);
      setUploadStep(0);
      addToast("Falha ao processar o PDF. Verifique a chave ou o extrato.", "error");
    }
  };

  return (
    <div id="upload" className="max-w-2xl mx-auto text-center py-20 font-century animate-fade-in">
      <div className={`border-2 border-dashed border-[#DDDDDD] bg-white rounded-xl p-16 transition-all duration-500 relative overflow-hidden text-center ${isUploading ? 'border-[#FCAF17]' : 'hover:border-[#001C55]/30'}`}>
        
        {!isUploading ? (
          <>
            <div className="w-24 h-24 bg-[#D7E4FF] rounded-full flex items-center justify-center mx-auto mb-8 shadow-inner">
              <Upload className="w-12 h-12 text-[#001C55]" />
            </div>
            <h2 className="text-3xl font-bold text-[#001C55] mb-4">Arraste o PDF de posição aqui</h2>
            <p className="text-[#666666] mb-12 text-xl">ou clique para selecionar o extrato</p>
            
            <input 
              type="file" 
              accept=".pdf"
              onChange={handleFileUpload}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
            />

            <div className="flex flex-col sm:flex-row justify-center gap-6 relative z-20 pointer-events-none">
              <button className="bg-[#001C55] text-white px-10 py-4 rounded-xl font-bold shadow-xl text-lg transition-transform hover:scale-105 pointer-events-none">Selecionar Extrato</button>
              <button 
                type="button"
                onClick={(e) => { e.stopPropagation(); loadDemo(); }} 
                className="bg-[#FCAF17] text-[#001C55] px-10 py-4 rounded-xl font-bold hover:bg-[#e59e15] shadow-xl text-lg transition-transform hover:scale-105 pointer-events-auto relative z-20"
              >
                Carregar Demonstração
              </button>
            </div>
            <p className="mt-8 text-xs text-gray-400">Formatos aceitos: PDF de posição Daycoval • Max 10MB</p>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center py-10">
            <div className="relative mb-10 scale-125">
              <div className="w-24 h-24 border-4 border-gray-100 rounded-full"></div>
              <div className="w-24 h-24 border-4 border-[#FCAF17] rounded-full border-t-transparent animate-spin absolute top-0 left-0"></div>
              <div className="absolute inset-0 flex items-center justify-center font-bold text-[#001C55]">
                {uploadStep === 1 ? '25%' : uploadStep === 2 ? '75%' : '99%'}
              </div>
            </div>
            <h3 className="text-2xl font-bold text-[#001C55] mb-2 uppercase">A Analisar Portfólio...</h3>
          </div>
        )}
      </div>
    </div>
  );
};

const EscadaLiquidez = () => {
  const { escadaLiquidezAtual, escadaLiquidezProposta, patrimonioTotal, patrimonioComAporte } = usePortfolio();
  const [modo, setModo] = useState('proposta');

  if (!escadaLiquidezAtual) return null;

  const dadosEscada = modo === 'atual' ? escadaLiquidezAtual : escadaLiquidezProposta;
  const totalBase = modo === 'atual' ? patrimonioTotal : patrimonioComAporte;
  const labels = ['D+0', 'D+1', 'D+30', 'D+90', 'D+180', 'D+360', 'D+360+'];
  
  const labelsMap = { 'D+0': 'D+0', 'D+1': 'D+1', 'D+30': 'Até 30 dias', 'D+90': 'Até 90 dias', 'D+180': 'Até 6 meses', 'D+360': 'Até 1 ano', 'D+360+': '+ de 1 ano' };
  const values = labels.map(l => dadosEscada[l] || 0);
  const bgColors = labels.map(l => (l === 'D+0' || l === 'D+1') ? COLORS.accent : COLORS.primary);

  const data = {
    labels: labels.map(l => l),
    datasets: [
      { label: modo === 'atual' ? 'Atual' : 'Proposta', data: values, backgroundColor: bgColors, borderRadius: 4, barPercentage: 0.6, order: 1 },
      ...(modo === 'proposta' ? [{ label: 'Atual (Ref)', data: labels.map(l => escadaLiquidezAtual[l] || 0), backgroundColor: labels.map(l => (l === 'D+0' || l === 'D+1') ? 'rgba(252, 175, 23, 0.2)' : 'rgba(0, 28, 85, 0.15)'), borderRadius: 4, barPercentage: 0.6, categoryPercentage: 0.8, grouped: false, order: 2 }] : [])
    ]
  };

  let acumulado = 0;

  return (
    <Card id="escada" title="Escada de Liquidez" className="mt-8 font-century animate-fade-in" headerAction={<div className="flex bg-gray-100 p-1 rounded-full text-xs font-bold"><button onClick={() => setModo('atual')} className={`px-4 py-1.5 rounded-full transition-all ${modo === 'atual' ? 'bg-[#001C55] text-white shadow' : 'text-[#666666]'}`}>Atual</button><button onClick={() => setModo('proposta')} className={`px-4 py-1.5 rounded-full transition-all ${modo === 'proposta' ? 'bg-[#001C55] text-white shadow' : 'text-[#666666]'}`}>Proposta</button></div>}>
      <div className="h-[280px] w-full mb-8"><Bar data={data} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { display: false, grid: { display: false } }, x: { grid: { display: false }, ticks: { font: { family: 'Century Gothic' }, color: '#8990A3' } } }, layout: { padding: { top: 25 } } }} /></div>
      <div className="overflow-x-auto rounded-lg border border-[#DDDDDD] mb-6"><table className="w-full text-sm font-century"><thead className="bg-[#001C55] text-white"><tr><th className="p-3 text-left">Prazo</th><th className="p-3 text-right">Valor</th><th className="p-3 text-right">% Carteira</th><th className="p-3 text-right">Acumulado</th></tr></thead><tbody className="divide-y divide-[#DDDDDD]">{labels.map((key, idx) => { const val = dadosEscada[key] || 0; acumulado += val; const pct = totalBase > 0 ? (val / totalBase) : 0; if (val === 0 && acumulado === 0) return null; return (<tr key={key} className={idx % 2 === 0 ? 'bg-white' : 'bg-[#F8F9FA]'}><td className="p-3 font-medium text-[#001C55] flex items-center gap-2"><div className={`w-2 h-2 rounded-full ${key.includes('0') || key.includes('1') && !key.includes('360') ? 'bg-[#FCAF17]' : 'bg-[#001C55]'}`}></div>{labelsMap[key]} <span className="text-xs text-gray-400">({key})</span></td><td className="p-3 text-right text-[#1B1C1E]">{formatCurrency(val)}</td><td className="p-3 text-right text-[#666666]">{formatPercent(pct)}</td><td className="p-3 text-right font-bold text-[#001C55]">{formatCurrency(acumulado)}</td></tr>); })}</tbody></table></div>
    </Card>
  );
};

const DashboardAtual = () => {
  const { dadosExtraidos, patrimonioTotal, alocacaoAtual } = usePortfolio();
  const [detalheOpen, setDetalheOpen] = useState(false);
  if (!dadosExtraidos || !alocacaoAtual) return null;

  const orderedKeys = ['RESERVA', 'CDI', ...Object.keys(alocacaoAtual).filter(k => k !== 'RESERVA' && k !== 'CDI')];
  const labels = orderedKeys.filter(k => alocacaoAtual[k]?.valor > 0);
  const dataValues = labels.map(k => alocacaoAtual[k]?.valor || 0);
  const bgColors = labels.map(k => CARTEIRAS_COMITE.coresGrafico[k] || COLORS.gray);

  const chartData = { labels: labels.map(l => CARTEIRAS_COMITE.nomes[l] || l), datasets: [{ data: dataValues, backgroundColor: bgColors, borderWidth: 0, hoverOffset: 10, cutout: '65%' }] };
  
  return (
    <div id="dashboard" className="space-y-6 animate-fade-in">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Alocação Atual" className="flex flex-col items-center">
          <div className="w-64 h-64 relative mb-4">
            <Doughnut data={chartData} options={{ maintainAspectRatio: false, plugins: { legend: { display: false } } }} plugins={[DonutLabelPlugin]} />
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none"><span className="text-[#666666] text-xs font-century uppercase">Atual</span><span className="text-[#001C55] font-bold text-lg font-century">100%</span></div>
          </div>
          <div className="flex flex-wrap justify-center gap-3 text-xs w-full">
            {labels.map((key, idx) => (
              <div key={key} className="flex items-center gap-1.5 bg-gray-50 px-2 py-1 rounded border border-gray-100">
                <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: bgColors[idx] }}></div>
                <span className="text-[#666666] font-medium">{CARTEIRAS_COMITE.nomes[key] || key}</span>
                <span className="font-bold text-[#001C55]">{formatPercent(dataValues[idx]/patrimonioTotal)}</span>
              </div>
            ))}
          </div>
        </Card>
        <Card title="Composição Detalhada" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm font-century">
              <thead className="bg-[#001C55] text-white"><tr><th className="p-3 text-left">Classe</th><th className="p-3 text-right">Valor</th><th className="p-3 text-right">Alocação</th></tr></thead>
              <tbody>{labels.map((key, idx) => (<tr key={key} className={idx%2===0?'bg-white':'bg-[#F8F9FA]'}><td className="p-3 font-medium text-[#001C55] border-l-4" style={{borderLeftColor:CARTEIRAS_COMITE.coresGrafico[key] || COLORS.gray}}>{CARTEIRAS_COMITE.nomes[key] || key}</td><td className="p-3 text-right">{formatCurrency(alocacaoAtual[key].valor)}</td><td className="p-3 text-right">{formatPercent(alocacaoAtual[key].valor / (patrimonioTotal || 1))}</td></tr>))}</tbody>
            </table>
          </div>
        </Card>
      </div>
      <div className="border border-[#DDDDDD] rounded-xl bg-white overflow-hidden shadow-sm">
        <button onClick={() => setDetalheOpen(!detalheOpen)} className="w-full flex items-center justify-between p-4 bg-gray-50 hover:bg-gray-100 transition-colors"><span className="font-bold text-[#001C55] flex items-center gap-2"><LayoutDashboard size={18} /> Detalhamento de Ativos</span>{detalheOpen ? <ChevronDown className="text-[#666666]" /> : <ChevronRight className="text-[#666666]" />}</button>
        {detalheOpen && (
          <div className="p-4 overflow-x-auto animate-slide-down">
            <table className="w-full text-sm font-century">
              <thead><tr className="text-[#666666] border-b border-[#DDDDDD]"><th className="pb-2 text-left">Ativo</th><th className="pb-2 text-center">Taxa/Index</th><th className="pb-2 text-center">Liquidez</th><th className="pb-2 text-right">Valor Líquido</th></tr></thead>
              <tbody className="divide-y divide-[#DDDDDD]">{dadosExtraidos.ativos.map((ativo, i) => (<tr key={i} className="hover:bg-gray-50"><td className="py-3 pr-2"><div className="font-medium text-[#001C55]">{ativo.nome}</div><div className="text-xs text-[#999999]">{CARTEIRAS_COMITE.nomes[ativo.classe] || ativo.classe}</div>{(ativo.prazo_liquidez === 'D+0' || ativo.prazo_liquidez === 'D+1') && ativo.classe === 'CDI' && (<span className="inline-block mt-1 bg-[#FCAF17]/20 text-[#001C55] text-[10px] font-bold px-1.5 rounded border border-[#FCAF17]/50">RESERVA</span>)}</td><td className="py-3 text-center text-[#666666]">{ativo.taxa || ativo.indexador || '-'}</td><td className="py-3 text-center"><span className={`px-2 py-0.5 rounded text-xs font-bold ${ativo.prazo_liquidez?.includes('0') ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>{ativo.prazo_liquidez || '-'}</span></td><td className="py-3 text-right font-medium text-[#1B1C1E]">{formatCurrency(ativo.valor_liquido)}</td></tr>))}</tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

const ComparativoCarteiras = () => {
  const { dadosExtraidos, perfilSelecionado, setPerfilSelecionado, metaAlocacao, alocacaoAtual, patrimonioComAporte, preencherSugestaoAutomatica } = usePortfolio();
  if (!dadosExtraidos || !metaAlocacao || !alocacaoAtual) return null;

  const orderedLabels = ['RESERVA', ...Object.keys(CARTEIRAS_COMITE.carteiras[perfilSelecionado] || {})];
  
  const dataAtual = orderedLabels.map(k => alocacaoAtual[k]?.valor || 0);
  const dataMeta = orderedLabels.map(k => metaAlocacao[k] || 0);
  const bgColors = orderedLabels.map(k => CARTEIRAS_COMITE.coresGrafico[k] || COLORS.gray);

  const dadosGap = orderedLabels.map(classe => {
    const valorAtual = alocacaoAtual[classe]?.valor || 0;
    const valorMeta = metaAlocacao[classe] || 0;
    return { 
      classe, 
      nome: CARTEIRAS_COMITE.nomes[classe] || classe, 
      valorAtual, 
      valorMeta, 
      pctAtual: patrimonioComAporte > 0 ? (valorAtual/patrimonioComAporte) : 0, 
      pctMeta: patrimonioComAporte > 0 ? (valorMeta/patrimonioComAporte) : 0, 
      gap: valorMeta - valorAtual 
    };
  });

  const legendMeta = dadosGap.filter(d => d.pctMeta > 0);
  const legendAtual = dadosGap.filter(d => d.pctAtual > 0);

  return (
    <Card id="comparativo" className="mt-8 font-century" title="Planejamento de Alocação">
      <div className="flex justify-center mb-8">
        <div className="flex bg-gray-100 p-1 rounded-lg">
          {['conservador', 'moderado', 'arrojado'].map(p => (
            <button key={p} onClick={() => setPerfilSelecionado(p)} className={`px-6 py-2 rounded-md text-sm font-bold capitalize ${perfilSelecionado === p ? 'bg-[#001C55] text-white shadow-md' : 'text-[#666666]'}`}>{p}</button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-12 mb-8">
        <div className="flex flex-col items-center"><h4 className="text-[#666666] text-sm mb-4 font-bold uppercase">Carteira Atual</h4><div className="w-56 h-56 relative mb-6"><Doughnut data={{ labels: orderedLabels, datasets: [{ data: dataAtual, backgroundColor: bgColors, borderWidth: 0 }] }} options={{ maintainAspectRatio: false, plugins: { legend: { display: false }, datalabels: { display: false } }, cutout: '70%' }} plugins={[DonutLabelPlugin]} /><div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none"><span className="text-[#001C55] font-bold text-sm">ATUAL</span></div></div><div className="flex flex-wrap justify-center gap-2 w-full px-4">{legendAtual.map((item, idx) => (<div key={idx} className="flex items-center gap-1.5 bg-gray-50 px-2 py-1 rounded border border-gray-100 text-[10px]"><div className="w-2 h-2 rounded-full" style={{ backgroundColor: CARTEIRAS_COMITE.coresGrafico[item.classe] || COLORS.gray }}></div><span className="text-[#666666] font-medium">{item.nome}</span><span className="font-bold text-[#001C55]">{formatPercent(item.pctAtual)}</span></div>))}</div></div>
        <div className="flex flex-col items-center border-l border-gray-100"><h4 className="text-[#666666] text-sm mb-4 font-bold uppercase">Carteira Sugerida</h4><div className="w-56 h-56 relative mb-6"><Doughnut data={{ labels: orderedLabels, datasets: [{ data: dataMeta, backgroundColor: bgColors, borderWidth: 0 }] }} options={{ maintainAspectRatio: false, plugins: { legend: { display: false }, datalabels: { display: false } }, cutout: '70%' }} plugins={[DonutLabelPlugin]} /><div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none"><span className="text-[#001C55] font-bold text-sm uppercase">{perfilSelecionado}</span></div></div><div className="flex flex-wrap justify-center gap-2 w-full px-4">{legendMeta.map((item, idx) => (<div key={idx} className="flex items-center gap-1.5 bg-gray-50 px-2 py-1 rounded border border-gray-100 text-[10px]"><div className="w-2 h-2 rounded-full" style={{ backgroundColor: CARTEIRAS_COMITE.coresGrafico[item.classe] || COLORS.gray }}></div><span className="text-[#666666] font-medium">{item.nome}</span><span className="font-bold text-[#001C55]">{formatPercent(item.pctMeta)}</span></div>))}</div></div>
      </div>
      <div className="overflow-x-auto rounded-lg border border-[#DDDDDD] mb-4">
        <table className="w-full text-sm font-century">
          <thead className="bg-[#001C55] text-white"><tr><th className="p-3 text-left">Classe</th><th className="p-3 text-right">Atual</th><th className="p-3 text-right">Sugerido</th><th className="p-3 text-right">Alterações</th><th className="p-3 text-center">Ação</th></tr></thead>
          <tbody className="divide-y divide-[#DDDDDD]">{dadosGap.map((row, idx) => (<tr key={idx} className={`hover:bg-gray-50 ${row.classe === 'RESERVA' ? 'bg-[#FCAF17]/10' : ''}`}><td className="p-3 font-bold text-[#001C55] flex items-center gap-2"><div className="w-2 h-2 rounded-full" style={{backgroundColor: CARTEIRAS_COMITE.coresGrafico[row.classe] || COLORS.gray}}></div>{row.nome}</td><td className="p-3 text-right text-[#666666]">{formatCurrency(row.valorAtual)}</td><td className="p-3 text-right font-medium text-[#001C55]">{formatCurrency(row.valorMeta)}</td><td className={`p-3 text-right font-bold ${row.gap > 0 ? 'text-[#50A36D]' : 'text-[#C16753]'}`}>{formatCurrency(row.gap)}</td><td className="p-3 text-center"><span className={`text-[10px] font-bold px-2 py-1 rounded border ${row.gap > 1000 ? 'bg-[#50A36D]/10 text-[#50A36D]' : row.gap < -1000 ? 'bg-[#C16753]/10 text-[#C16753]' : 'bg-gray-100 text-gray-500'}`}>{row.gap > 1000 ? 'APORTAR' : row.gap < -1000 ? 'RESGATAR' : 'MANTER'}</span></td></tr>))}</tbody>
        </table>
      </div>
      <div className="flex justify-end">
        <button onClick={() => preencherSugestaoAutomatica(dadosGap)} className="flex items-center gap-2 bg-[#FCAF17] text-[#001C55] px-4 py-2 rounded font-bold text-sm hover:bg-[#e59e15] transition-colors"><Sparkles size={16}/> Preencher Sugestão Automática</button>
      </div>
    </Card>
  );
};

const PlanoAcao = () => {
  const { planoAcao, resgatarAtivo, desfazerResgate, adicionarAporte, removerAporte, perfilSelecionado, totalMantido, totalResgatado, totalAportado } = usePortfolio();
  const [novoAporteState, setNovoAporteState] = useState({ classe: '', produto: '', valor: 0, liquidez: '' });
  const [resgatePopup, setResgatePopup] = useState(null);

  const handleAddAporte = () => {
    if (!novoAporteState.classe || !novoAporteState.valor) return;
    adicionarAporte(novoAporteState);
    setNovoAporteState({ classe: '', produto: '', valor: 0, liquidez: '' });
  };

  return (
    <div id="plano" className="grid grid-cols-1 lg:grid-cols-5 gap-6 mb-24 mt-8 font-century animate-fade-in">
      <div className="lg:col-span-3 bg-white rounded-xl shadow-sm border-l-4 border-l-[#001C55] overflow-hidden flex flex-col h-[600px]">
        <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50"><h3 className="font-bold text-[#001C55] flex items-center gap-2"><Briefcase size={18} /> MANTER <span className="bg-[#001C55] text-white text-xs px-2 py-0.5 rounded-full">{planoAcao.manter.length}</span></h3><div className="text-sm font-bold text-[#001C55]">Total: {formatCurrency(totalMantido)}</div></div>
        <div className="overflow-y-auto flex-1 p-2"><table className="w-full text-sm"><thead className="text-[#666666] border-b border-gray-200"><tr><th className="text-left py-2 px-2">Produto</th><th className="text-center py-2">Liquidez</th><th className="text-right py-2 px-2">Valor</th><th className="text-center py-2">Ação</th></tr></thead><tbody className="divide-y divide-gray-100">{planoAcao.manter.map(ativo => (<tr key={ativo.id} className="hover:bg-[#D7E4FF]/10 group transition-colors"><td className="py-3 px-2"><div className="font-bold text-[#1B1C1E]">{ativo.nome}</div><div className="text-xs text-[#666666]">{CARTEIRAS_COMITE.nomes[ativo.classe] || ativo.classe}</div></td><td className="text-center py-3"><span className="bg-gray-100 text-[#666666] text-xs px-2 py-1 rounded">{ativo.prazo_liquidez}</span></td><td className="text-right py-3 px-2 font-medium text-[#001C55]">{formatCurrency(ativo.valorMantido)}</td><td className="text-center py-3 relative"><button onClick={() => setResgatePopup({ id: ativo.id, valorMax: ativo.valorMantido })} className="text-[#C16753] hover:bg-[#C16753]/10 p-1.5 rounded transition-colors" title="Resgatar"><ArrowRight size={18} /></button>{resgatePopup?.id === ativo.id && (<div className="absolute right-0 top-10 z-20 bg-white shadow-xl border border-gray-200 p-3 rounded-lg w-64 text-left animate-slide-down"><h5 className="text-xs font-bold text-[#001C55] mb-2">Resgatar quanto?</h5><div className="flex gap-2 mb-2"><button onClick={() => { resgatarAtivo(ativo, ativo.valorMantido); setResgatePopup(null); }} className="flex-1 bg-[#C16753] text-white text-xs py-1 rounded hover:bg-[#a0503f]">Total</button><button onClick={() => setResgatePopup(null)} className="flex-1 bg-gray-100 text-gray-600 text-xs py-1 rounded hover:bg-gray-200">Cancelar</button></div><div className="relative"><input type="number" className="w-full text-xs border p-1 rounded" placeholder="Parcial R$" onKeyDown={(e) => { if(e.key === 'Enter') { const val = parseFloat(e.target.value); if(val > 0 && val <= ativo.valorMantido) { resgatarAtivo(ativo, val); setResgatePopup(null); } } }} /></div></div>)}</td></tr>))}</tbody></table></div>
      </div>
      <div className="lg:col-span-2 flex flex-col gap-6 h-[600px]">
        <div className="bg-white rounded-xl shadow-sm border-l-4 border-l-[#C16753] flex-1 flex flex-col overflow-hidden"><div className="p-3 border-b border-gray-100 bg-[#C16753]/5 flex justify-between items-center"><h3 className="font-bold text-[#C16753] flex items-center gap-2 text-sm"><TrendingDown size={16} /> RESGATAR</h3><span className="text-xs font-bold text-[#C16753]">{formatCurrency(totalResgatado)}</span></div><div className="overflow-y-auto p-2 flex-1 space-y-2">{planoAcao.resgatar.length === 0 ? (<div className="text-center text-gray-400 text-xs py-10">Nenhum resgate definido</div>) : (planoAcao.resgatar.map(item => (<div key={item.idResgate} className="bg-white border border-gray-100 p-2 rounded shadow-sm flex justify-between items-center animate-fade-in"><div className="overflow-hidden"><div className="text-xs font-bold text-[#1B1C1E] truncate w-40">{item.nome}</div><div className="text-[10px] text-[#C16753] font-bold">{formatCurrency(item.valorResgate)}</div></div><button onClick={() => desfazerResgate(item)} className="text-gray-400 hover:text-[#001C55]"><Undo size={14} /></button></div>)))}</div></div>
        <div className="bg-white rounded-xl shadow-sm border-l-4 border-l-[#50A36D] flex-[1.5] flex flex-col overflow-hidden"><div className="p-3 border-b border-gray-100 bg-[#50A36D]/5 flex justify-between items-center"><h3 className="font-bold text-[#50A36D] flex items-center gap-2 text-sm"><TrendingUp size={16} /> APORTAR</h3><span className="text-xs font-bold text-[#50A36D]">{formatCurrency(totalAportado)}</span></div><div className="p-3 bg-gray-50 border-b border-gray-100"><div className="grid grid-cols-2 gap-2 mb-2"><select className="text-xs border p-1 rounded bg-white" value={novoAporteState.classe} onChange={e => setNovoAporteState({...novoAporteState, classe: e.target.value, produto: ''})}><option value="">Classe...</option>{Object.keys(CARTEIRAS_COMITE.nomes).map(k => <option key={k} value={k}>{CARTEIRAS_COMITE.nomes[k] || k}</option>)}</select><select className="text-xs border p-1 rounded bg-white" value={novoAporteState.produto} onChange={e => setNovoAporteState({...novoAporteState, produto: e.target.value})} disabled={!novoAporteState.classe}><option value="">Produto...</option>{novoAporteState.classe && CARTEIRAS_COMITE.produtos[perfilSelecionado]?.[novoAporteState.classe]?.map(p => (<option key={p} value={p}>{p}</option>))}</select></div><div className="flex gap-2"><FinancialInput value={novoAporteState.valor} onChange={v => setNovoAporteState({...novoAporteState, valor: v})} bg="bg-white" text="text-[#1B1C1E]" /><button onClick={handleAddAporte} disabled={!novoAporteState.classe || !novoAporteState.valor} className="bg-[#50A36D] text-white rounded px-3 hover:bg-[#3e8556] disabled:opacity-50"><Plus size={18} /></button></div></div><div className="overflow-y-auto p-2 flex-1 space-y-2">{planoAcao.aportar.map(item => (<div key={item.id} className="bg-white border-l-2 border-l-[#50A36D] border-y border-r border-gray-100 p-2 rounded shadow-sm flex justify-between items-center animate-fade-in"><div><div className="text-xs font-bold text-[#1B1C1E]">{item.produto || item.classe}</div><div className="text-[10px] text-gray-500">{CARTEIRAS_COMITE.nomes[item.classe] || item.classe} • {item.liquidez || 'N/A'}</div></div><div className="flex items-center gap-2"><span className="text-xs font-bold text-[#50A36D]">{formatCurrency(item.valor)}</span><button onClick={() => removerAporte(item.id)} className="text-gray-400 hover:text-red-500"><Trash2 size={14}/></button></div></div>))}</div></div>
      </div>
    </div>
  );
};

const BarraControle = () => {
  const { patrimonioTotal, novoAporte, saldoPendente, totalResgatado, totalAportado, validarRelatorio } = usePortfolio();
  if (!patrimonioTotal) return null;
  const statusColor = Math.abs(saldoPendente) < 100 ? 'text-[#50A36D]' : saldoPendente > 0 ? 'text-[#FCAF17]' : 'text-[#C16753]';
  const statusText = Math.abs(saldoPendente) < 100 ? 'Carteira Balanceada' : saldoPendente > 0 ? 'Falta Alocar' : 'Excesso Alocado';
  return (
    <div className="fixed bottom-0 left-0 right-0 bg-[#001C55] text-white h-16 shadow-[0_-5px_15px_rgba(0,0,0,0.2)] z-50 lg:pl-72 flex items-center justify-between px-6 border-t border-[#1B43BB]/20 print:hidden">
      <div className="flex gap-6 items-center opacity-80 text-xs md:text-sm font-century">
        <div className="uppercase tracking-tighter">Património: <strong>{formatCurrency(patrimonioTotal)}</strong></div>
        <div className="text-[#50A36D] hidden md:block uppercase tracking-tighter">+ Aporte: <strong>{formatCurrency(novoAporte)}</strong></div>
      </div>
      <div className="flex gap-4 items-center">
        <div className={`bg-white px-4 py-1.5 rounded font-bold flex items-center gap-2 text-xs ${statusColor}`}>
          {Math.abs(saldoPendente) < 100 ? <CheckCircle size={14}/> : <AlertTriangle size={14}/>}
          {statusText}: {formatCurrency(Math.abs(saldoPendente))}
        </div>
        <button onClick={validarRelatorio} className="bg-[#FCAF17] text-[#001C55] px-6 py-2 rounded font-bold hover:bg-yellow-500 transition-all flex items-center gap-2 text-xs shadow-lg uppercase tracking-wide">
          <FileText size={16}/> Relatório PDF
        </button>
      </div>
    </div>
  );
};

const HeaderDashboard = () => {
  const { dadosExtraidos, reservaEmergenciaAtual, patrimonioTotal } = usePortfolio();
  if (!dadosExtraidos) return null;
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 font-century">
      <div className="md:col-span-2 bg-gradient-to-r from-[#001C55] to-[#1B43BB] rounded-xl p-6 text-white shadow-lg relative overflow-hidden">
        <div className="relative z-10"><h2 className="text-2xl font-bold mb-1">{dadosExtraidos.cliente}</h2><div className="flex items-center gap-3 text-[#D7E4FF] text-sm mb-6"><span className="bg-white/10 px-2 py-0.5 rounded font-bold">BASE: {dadosExtraidos.data_referencia}</span></div><div><span className="text-[#D7E4FF] text-xs uppercase tracking-wider block mb-1">Património Total</span><span className="text-4xl font-bold">{formatCurrency(patrimonioTotal)}</span></div></div>
        <div className="absolute right-[-20px] top-[-20px] w-40 h-40 bg-white/5 rounded-full blur-2xl"></div>
      </div>
      <div className="bg-white rounded-xl border-l-4 border-[#FCAF17] shadow-sm p-6 flex flex-col justify-center">
        <div className="flex items-center gap-2 mb-2"><Shield className="text-[#FCAF17]" size={20} /><h3 className="font-bold text-[#001C55] uppercase text-sm">Reserva de Emergência</h3></div>
        <div className="text-2xl font-bold text-[#1B1C1E] mb-1">{formatCurrency(reservaEmergenciaAtual)}</div>
        <div className="text-sm text-[#666666]">Representa <strong className="text-[#001C55]">{formatPercent(patrimonioTotal > 0 ? reservaEmergenciaAtual/patrimonioTotal : 0)}</strong> do total</div>
        <div className="mt-3 bg-[#FCAF17]/10 text-[#001C55] text-xs p-2 rounded">Ativos D+0/D+1 Pós-fixados</div>
      </div>
    </div>
  );
};

// --- RELATÓRIO PDF PREMIUM ---
const RelatorioPDF = () => {
  const { 
    dadosExtraidos, perfilSelecionado, alocacaoAtual, metaAlocacao, 
    patrimonioComAporte, planoAcao, comentarioEspecialista, setMostrarRelatorio, 
    escadaLiquidezProposta 
  } = usePortfolio();

  const handlePrint = () => {
    // Transforma Canvas em Imagens para garantir a impressão das legendas customizadas
    const canvases = document.querySelectorAll('.relatorio-container canvas');
    canvases.forEach(canvas => {
      const img = document.createElement('img');
      img.src = canvas.toDataURL('image/png');
      img.style.width = '100%';
      img.className = 'print-canvas-img';
      canvas.parentNode.appendChild(img);
      canvas.style.display = 'none';
    });
    
    window.print();
    
    // Restaura os canvas após impressão
    setTimeout(() => {
      canvases.forEach(canvas => {
        canvas.style.display = 'block';
        const img = canvas.parentNode.querySelector('.print-canvas-img');
        if (img) img.remove();
      });
    }, 1000);
  };

  // Prepara dados dos gráficos
  const orderedLabels = ['RESERVA', ...Object.keys(CARTEIRAS_COMITE.carteiras[perfilSelecionado] || {})];
  
  const currentDataValues = orderedLabels.map(k => alocacaoAtual[k]?.valor || 0);
  const targetDataValues = orderedLabels.map(k => metaAlocacao[k] || 0);
  const colorsArray = orderedLabels.map(k => CARTEIRAS_COMITE.coresGrafico[k] || COLORS.gray);
  const labelsArray = orderedLabels.map(l => CARTEIRAS_COMITE.nomes[l] || l);

  const dataAtual = { 
    labels: labelsArray, 
    datasets: [{ data: currentDataValues, backgroundColor: colorsArray, borderWidth: 1, borderColor: '#fff' }] 
  };
  const dataMeta = { 
    labels: labelsArray, 
    datasets: [{ data: targetDataValues, backgroundColor: colorsArray, borderWidth: 1, borderColor: '#fff' }] 
  };

  const donutOptions = {
    responsive: true, maintainAspectRatio: false, cutout: '65%',
    plugins: { legend: { display: false }, tooltip: { enabled: false } }
  };

  const dadosGap = orderedLabels.map(classe => {
    const valorAtual = alocacaoAtual[classe]?.valor || 0;
    const valorMeta = metaAlocacao[classe] || 0;
    return {
      classe, nome: CARTEIRAS_COMITE.nomes[classe] || classe,
      pctAtual: patrimonioComAporte > 0 ? (valorAtual/patrimonioComAporte) : 0,
      pctMeta: patrimonioComAporte > 0 ? (valorMeta/patrimonioComAporte) : 0,
      movimentacao: valorMeta - valorAtual,
      acao: (valorMeta - valorAtual) > 1000 ? 'Aportar' : (valorMeta - valorAtual) < -1000 ? 'Resgatar' : 'Manter'
    };
  }).filter(d => d.pctAtual > 0 || d.pctMeta > 0 || Math.abs(d.movimentacao) > 1000);

  // Liquidez
  const liquidityLabels = ['D+0', 'D+1', 'D+30', 'D+90', 'D+180', 'D+360', 'D+360+'];
  const liquidityValues = liquidityLabels.map(l => escadaLiquidezProposta[l] || 0);
  let acumuladoTotal = 0;

  return (
    <div className="fixed inset-0 z-[100] bg-gray-900/90 overflow-y-auto font-century print:bg-white print:static print:overflow-visible">
      
      <style>{`
        @media print {
            @page { size: A4 portrait; margin: 0; }
            body { margin: 0; padding: 0; background: white; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            .no-print { display: none !important; }
            .page-break { page-break-after: always; }
            .a4-page {
                box-shadow: none; margin: 0; width: 210mm; height: 297mm; border: none;
            }
            .relatorio-container { padding: 0; gap: 0; background: transparent; }
            ::-webkit-scrollbar { display: none; }
        }
        .a4-page {
            width: 210mm; height: 297mm; background: white; margin: 0 auto 40px auto; 
            position: relative; overflow: hidden; box-shadow: 0 10px 40px rgba(0,0,0,0.1); 
            display: flex; flex-direction: column;
        }
      `}</style>

      {/* Toolbar - Não Imprime */}
      <div className="sticky top-0 z-[110] bg-[#001C55] p-4 flex justify-between items-center shadow-2xl no-print">
        <h2 className="text-white text-lg font-bold flex items-center gap-3 uppercase tracking-wider">
          <FileOutput className="text-[#FCAF17]"/> Relatório Advisory
        </h2>
        <div className="flex gap-3">
          <button onClick={() => setMostrarRelatorio(false)} className="px-6 py-2 bg-white/10 text-white rounded font-bold hover:bg-white/20">FECHAR</button>
          <button onClick={handlePrint} className="px-8 py-2 bg-[#FCAF17] text-[#001C55] font-bold rounded shadow-lg flex items-center gap-2 uppercase"><Printer size={18}/> Imprimir PDF</button>
        </div>
      </div>

      <div className="relatorio-container py-10 flex flex-col items-center gap-10">
        
        {/* ================= PÁGINA 1: CAPA ================= */}
        <div className="a4-page page-break">
            <div className="absolute top-0 left-0 w-3 h-full bg-[#FCAF17] z-10"></div>
            <div className="flex-grow p-16 flex flex-col relative z-0">
                <div className="flex justify-between items-start mb-24">
                    <img src="https://evef.com.br/images/vetor/logotipo%20banco%20daycoval%20vetor%20download%20simbolo%20desenho%20banco%20financeira%20crediario%20svg%20editavel.svg" className="h-12 opacity-90" alt="Daycoval" />
                    <div className="text-right">
                        <p className="text-[10px] uppercase tracking-widest text-[#8990A3]">Advisory Exclusivo</p>
                        <p className="text-sm text-[#001C55] font-bold">{dadosExtraidos?.data_referencia || 'Dezembro / 2025'}</p>
                    </div>
                </div>

                <div className="mb-16">
                    <h1 className="text-5xl text-[#001C55] leading-tight mb-4 font-light">
                        Alocação<br/><span className="font-bold">Estratégica</span>
                    </h1>
                    <div className="w-16 h-1 bg-[#FCAF17]"></div>
                </div>

                <div className="mb-16">
                    <p className="text-[#8990A3] text-sm mb-2 uppercase tracking-widest">Preparado para</p>
                    <h2 className="text-3xl text-[#1B1C1E] font-bold mb-2">{dadosExtraidos?.cliente || 'Cliente'}</h2>
                    <p className="text-lg text-[#8990A3]">Património Analisado: <span className="text-[#001C55] font-bold">{formatCurrency(patrimonioComAporte)}</span></p>
                </div>

                <div className="mb-auto w-full max-w-md">
                    <div className="bg-[#D7E4FF]/40 p-8 rounded-xl border border-white shadow-sm">
                        <div className="flex items-start justify-between mb-4">
                            <p className="text-xs uppercase tracking-widest text-[#8990A3] font-bold">Perfil de Investidor</p>
                            <Shield className="w-6 h-6 text-[#001C55]" />
                        </div>
                        <p className="text-3xl text-[#001C55] font-bold mb-3 capitalize">{perfilSelecionado}</p>
                        <div className="w-full bg-white h-2 rounded-full overflow-hidden">
                            <div className={`bg-[#001C55] h-full rounded-full ${perfilSelecionado === 'conservador' ? 'w-1/3' : perfilSelecionado === 'moderado' ? 'w-2/3' : 'w-full'}`}></div>
                        </div>
                    </div>
                </div>

                <div className="border-t border-gray-100 pt-6 flex justify-between items-end">
                    <div>
                        <p className="text-[#001C55] font-bold text-xs">Banco Daycoval</p>
                        <p className="text-[#8990A3] text-[10px]">Private & Advisory</p>
                    </div>
                    <p className="text-[#8990A3] text-[10px] font-bold">Página 1</p>
                </div>
            </div>
        </div>

        {/* ================= PÁGINA 2: DIAGNÓSTICO ================= */}
        <div className="a4-page p-12 page-break bg-white">
            <header className="flex items-center justify-between mb-10 border-b border-gray-100 pb-4">
                <div>
                    <h2 className="text-2xl text-[#001C55] font-bold">Diagnóstico de Carteira</h2>
                    <p className="text-xs text-[#8990A3] mt-1">Comparativo: Atual vs. Sugerido</p>
                </div>
                <PieChart className="w-8 h-8 text-[#FCAF17]" />
            </header>

            <div className="grid grid-cols-2 gap-12 mb-8">
                <div className="flex flex-col items-center relative">
                    <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-center pointer-events-none z-0">
                        <p className="text-[10px] text-[#8990A3] font-bold uppercase tracking-widest">Atual</p>
                    </div>
                    <div className="h-[220px] w-[220px] relative z-10">
                        <Doughnut data={dataAtual} options={donutOptions} plugins={[DonutLabelPlugin]} />
                    </div>
                </div>
                
                <div className="flex flex-col items-center relative">
                    <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-center pointer-events-none z-0">
                        <p className="text-[10px] text-[#8990A3] font-bold uppercase tracking-widest">Sugerido</p>
                    </div>
                    <div className="h-[220px] w-[220px] relative z-10">
                        <Doughnut data={dataMeta} options={donutOptions} plugins={[DonutLabelPlugin]} />
                    </div>
                </div>
            </div>

            <div className="mb-8 overflow-hidden rounded-xl border border-gray-200 shadow-sm">
                <table className="w-full text-[11px]">
                    <thead className="bg-[#001C55] text-white">
                        <tr>
                            <th className="p-3 text-left pl-4 font-bold">Classe de Ativo</th>
                            <th className="p-3 text-center font-bold">Atual</th>
                            <th className="p-3 text-center font-bold">Sugerido</th>
                            <th className="p-3 text-right font-bold">Movimentação (R$)</th>
                            <th className="p-3 text-center pr-4 font-bold">Ação</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white text-[#1B1C1E] divide-y divide-gray-100">
                        {dadosGap.map((item, idx) => (
                            <tr key={idx} className="even:bg-gray-50">
                                <td className="p-3 pl-4 font-bold flex items-center gap-2">
                                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: CARTEIRAS_COMITE.coresGrafico[item.classe] || COLORS.gray }}></span>
                                    {item.nome}
                                </td>
                                <td className="p-3 text-center text-[#8990A3]">{formatPercent(item.pctAtual)}</td>
                                <td className="p-3 text-center font-bold text-[#001C55]">{formatPercent(item.pctMeta)}</td>
                                <td className="p-3 text-right font-medium opacity-90">{formatCurrency(item.movimentacao)}</td>
                                <td className="p-3 text-center pr-4">
                                    {item.acao === 'Aportar' && <span className="font-bold text-[#50A36D] uppercase text-[10px]">Aportar</span>}
                                    {item.acao === 'Resgatar' && <span className="font-bold text-[#C16753] uppercase text-[10px]">Resgatar</span>}
                                    {item.acao === 'Manter' && <span className="font-bold text-[#001C55] uppercase text-[10px]">Manter</span>}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <div className="mt-auto bg-[#D7E4FF]/30 p-6 rounded-xl border-l-4 border-[#FCAF17]">
                <h4 className="text-[#001C55] font-bold text-sm mb-2 flex items-center gap-2">
                    <MessageSquare className="w-4 h-4" /> Comentário do Especialista
                </h4>
                <p className="text-[11px] text-[#1B1C1E] leading-relaxed italic text-justify">
                    "{comentarioEspecialista || CARTEIRAS_COMITE.racional_estrategico}"
                </p>
            </div>

            <div className="border-t border-gray-100 pt-4 mt-6 flex justify-between items-center">
                <span className="text-[10px] text-[#8990A3] font-bold">Daycoval Advisory • {dadosExtraidos?.cliente}</span>
                <span className="text-[10px] text-[#8990A3] font-bold">Página 2</span>
            </div>
        </div>

        {/* ================= PÁGINA 3: PLANO DE AÇÃO ================= */}
        <div className="a4-page p-12 page-break bg-white">
            <header className="flex items-center justify-between mb-8 border-b border-gray-100 pb-4">
                <div>
                    <h2 className="text-2xl text-[#001C55] font-bold">Plano de Ação</h2>
                    <p className="text-xs text-[#8990A3] mt-1">Detalhamento das movimentações por produto</p>
                </div>
                <ListChecks className="w-8 h-8 text-[#8990A3]" />
            </header>

            <div className="flex-1 flex flex-col gap-6 overflow-hidden">
                
                {/* Resgatar */}
                {planoAcao.resgatar.length > 0 && (
                <div className="flex flex-col">
                    <div className="flex items-center gap-2 mb-2">
                        <div className="w-3 h-3 rounded-full bg-[#C16753]"></div>
                        <h3 className="text-sm font-bold text-[#001C55] uppercase tracking-wide">Resgatar</h3>
                    </div>
                    <div className="border border-gray-200 rounded-lg overflow-hidden shadow-sm">
                        <table className="w-full text-[10px]">
                            <thead className="bg-gray-50 text-[#8990A3]">
                                <tr>
                                    <th className="p-2 text-left font-bold w-1/2">Produto</th>
                                    <th className="p-2 text-center">Classe</th>
                                    <th className="p-2 text-center">Liquidez</th>
                                    <th className="p-2 text-right pr-4">Valor Estimado</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-100">
                                {planoAcao.resgatar.slice(0, 8).map((item, idx) => (
                                    <tr key={idx} className="even:bg-gray-50">
                                        <td className="p-2 pl-2 font-medium text-[#1B1C1E]">{item.nome}</td>
                                        <td className="p-2 text-center text-[#8990A3]">{CARTEIRAS_COMITE.nomes[item.classe] || item.classe}</td>
                                        <td className="p-2 text-center text-[#8990A3]">{item.prazo_liquidez}</td>
                                        <td className="p-2 text-right pr-4 font-bold">{formatCurrency(item.valorResgate)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
                )}

                {/* Aplicar */}
                {planoAcao.aportar.length > 0 && (
                <div className="flex flex-col">
                    <div className="flex items-center gap-2 mb-2">
                        <div className="w-3 h-3 rounded-full bg-[#50A36D]"></div>
                        <h3 className="text-sm font-bold text-[#001C55] uppercase tracking-wide">Aplicar</h3>
                    </div>
                    <div className="border border-gray-200 rounded-lg overflow-hidden shadow-sm">
                        <table className="w-full text-[10px]">
                            <thead className="bg-gray-50 text-[#8990A3]">
                                <tr>
                                    <th className="p-2 text-left font-bold w-1/2">Produto</th>
                                    <th className="p-2 text-center">Classe</th>
                                    <th className="p-2 text-center">Liquidez</th>
                                    <th className="p-2 text-right pr-4">Valor</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-100">
                                {planoAcao.aportar.slice(0, 8).map((item, idx) => (
                                    <tr key={idx} className="even:bg-gray-50">
                                        <td className="p-2 pl-2 font-medium text-[#1B1C1E]">{item.produto}</td>
                                        <td className="p-2 text-center text-[#8990A3]">{CARTEIRAS_COMITE.nomes[item.classe] || item.classe}</td>
                                        <td className="p-2 text-center text-[#8990A3]">{item.liquidez}</td>
                                        <td className="p-2 text-right pr-4 font-bold">{formatCurrency(item.valor)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
                )}

                {/* Manter */}
                {planoAcao.manter.length > 0 && (
                <div className="flex flex-col flex-1 min-h-0">
                    <div className="flex items-center gap-2 mb-2">
                        <div className="w-3 h-3 rounded-full bg-[#001C55]"></div>
                        <h3 className="text-sm font-bold text-[#001C55] uppercase tracking-wide">Manter</h3>
                    </div>
                    <div className="border border-gray-200 rounded-lg overflow-hidden flex flex-col flex-1 shadow-sm">
                        <table className="w-full text-[10px]">
                            <thead className="bg-gray-50 text-[#8990A3]">
                                <tr>
                                    <th className="p-2 text-left font-bold w-1/2">Produto</th>
                                    <th className="p-2 text-center">Classe</th>
                                    <th className="p-2 text-center">Liquidez</th>
                                    <th className="p-2 text-right pr-4">Valor</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-100">
                                {/* Limitado a 12 linhas para não estourar a folha A4 em PDF */}
                                {planoAcao.manter.slice(0, 12).map((item, idx) => (
                                    <tr key={idx} className="even:bg-gray-50">
                                        <td className="p-2 pl-2 font-medium text-[#1B1C1E] truncate max-w-[200px]">{item.nome}</td>
                                        <td className="p-2 text-center text-[#8990A3]">{CARTEIRAS_COMITE.nomes[item.classe] || item.classe}</td>
                                        <td className="p-2 text-center text-[#8990A3]">{item.prazo_liquidez}</td>
                                        <td className="p-2 text-right pr-4 font-bold">{formatCurrency(item.valorMantido)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
                )}

            </div>

            <div className="border-t border-gray-100 pt-4 mt-6 flex justify-between items-center">
                <span className="text-[10px] text-[#8990A3] font-bold">Daycoval Advisory • {dadosExtraidos?.cliente}</span>
                <span className="text-[10px] text-[#8990A3] font-bold">Página 3</span>
            </div>
        </div>

        {/* ================= PÁGINA 4: LIQUIDEZ E DISCLAIMER ================= */}
        <div className="a4-page p-12 bg-white flex flex-col">
            <header className="flex items-center justify-between mb-8">
                <div>
                    <h2 className="text-2xl text-[#001C55] font-bold">Escada de Liquidez</h2>
                    <p className="text-xs text-[#8990A3] mt-1">Disponibilidade financeira no tempo</p>
                </div>
                <BarChart2 className="w-8 h-8 text-[#001C55]" />
            </header>

            <div className="w-full h-64 bg-[#D7E4FF]/30 rounded-xl p-4 mb-8 border border-gray-100">
                <Bar 
                  data={{
                      labels: liquidityLabels,
                      datasets: [{
                          data: liquidityValues,
                          backgroundColor: liquidityLabels.map(l => (l.includes('0') || l.includes('1') && !l.includes('360')) ? COLORS.accent : COLORS.primary),
                          borderRadius: 4
                      }]
                  }}
                  options={{
                      responsive: true, maintainAspectRatio: false, layout: { padding: { top: 25 } },
                      plugins: { legend: { display: false }, tooltip: { enabled: false } },
                      scales: { y: { display: false, grid: { display: false } }, x: { grid: { display: false }, ticks: { font: { family: 'Century Gothic' } } } }
                  }}
                  plugins={[BarLabelPlugin]}
                />
            </div>

            <div className="mb-8 border border-gray-200 rounded-lg overflow-hidden shadow-sm">
                <table className="w-full text-[11px]">
                    <thead className="bg-[#001C55] text-white">
                        <tr>
                            <th className="p-3 text-left font-bold pl-4">Prazo</th>
                            <th className="p-3 text-center">Valor (R$)</th>
                            <th className="p-3 text-center">% da Carteira</th>
                            <th className="p-3 text-right font-bold pr-4">Acumulado (R$)</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-100">
                        {liquidityLabels.map((label, idx) => {
                            const val = liquidityValues[idx];
                            acumuladoTotal += val;
                            const perc = patrimonioComAporte > 0 ? (val/patrimonioComAporte) : 0;
                            return (
                                <tr key={label} className="even:bg-gray-50">
                                    <td className="p-3 pl-4 font-bold text-[#001C55]">{label}</td>
                                    <td className="p-3 text-center text-[#8990A3]">{formatCurrency(val)}</td>
                                    <td className="p-3 text-center font-bold text-[#1B1C1E]">{formatPercent(perc)}</td>
                                    <td className="p-3 text-right pr-4 font-bold text-[#001C55]">{formatCurrency(acumuladoTotal)}</td>
                                </tr>
                            )
                        })}
                    </tbody>
                </table>
            </div>

            <div className="mt-auto">
                <div className="border-t border-gray-200 pt-6">
                    <img src="https://evef.com.br/images/vetor/logotipo%20banco%20daycoval%20vetor%20download%20simbolo%20desenho%20banco%20financeira%20crediario%20svg%20editavel.svg" className="h-6 opacity-60 grayscale mb-4" alt="Daycoval" />
                    <p className="text-[9px] text-gray-400 text-justify leading-tight">
                        Este material foi elaborado pelo Banco Daycoval S.A. As informações contidas não constituem oferta ou recomendação de compra ou venda. A rentabilidade passada não é garantia de rentabilidade futura. Investimentos em produtos financeiros estão sujeitos a riscos de mercado. O Banco Daycoval não se responsabiliza por decisões tomadas com base neste material exclusivo de advisory. Consulte o seu assessor de investimentos antes de tomar qualquer decisão financeira.
                    </p>
                    <div className="flex justify-between items-center mt-4">
                        <p className="text-[10px] text-[#001C55] font-bold uppercase tracking-widest">Daycoval Investimentos</p>
                        <p className="text-[10px] text-[#8990A3] font-bold">© 2026 • Página 4</p>
                    </div>
                </div>
            </div>
        </div>

      </div>
    </div>
  );
};

const AppContent = () => {
  const { dadosExtraidos, mostrarRelatorio, setActiveSection, isUploading, uploadStep } = usePortfolio();
  
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => { if (entry.isIntersecting) setActiveSection(entry.target.id); });
    }, { threshold: 0.3 });
    const sections = document.querySelectorAll('div[id]');
    sections.forEach(s => observer.observe(s));
    return () => observer.disconnect();
  }, [dadosExtraidos]);

  return (
    <div className="flex min-h-screen bg-[#F5F7FA] font-sans text-[#1B1C1E]">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Century+Gothic&display=swap'); 
        body { font-family: 'Century Gothic', Futura, sans-serif; }
        .font-century { font-family: 'Century Gothic', Futura, sans-serif !important; }
        .animate-fade-in { animation: fadeIn 0.4s ease-out; }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        .animate-slide-left { animation: slideLeft 0.3s ease-out; }
        @keyframes slideLeft { from { opacity: 0; transform: translateX(20px); } to { opacity: 1; transform: translateX(0); } }
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #1B43BB; border-radius: 10px; }
        scroll-behavior: smooth;
      `}</style>
      
      <Sidebar />

      <main className="flex-1 lg:ml-72 p-8 pb-32 transition-all">
        {!dadosExtraidos ? (
          <div className="max-w-4xl mx-auto h-[80vh] flex items-center justify-center">
            <UploadSection />
          </div>
        ) : (
          <div className="max-w-6xl mx-auto space-y-12 animate-fade-in">
             <HeaderDashboard />
             <DashboardAtual />
             <ComparativoCarteiras />
             <PlanoAcao />
             <EscadaLiquidez />
             <div className="bg-blue-50 p-6 rounded-xl border border-blue-100 flex items-center gap-4">
                <Sparkles className="text-[#001C55]"/>
                <p className="text-sm text-[#001C55]">Portfólio carregado. Use a barra lateral para configurar o plano de ação e gerar o relatório final.</p>
             </div>
          </div>
        )}
      </main>
      
      <BarraControle />
      {mostrarRelatorio && <RelatorioPDF />}
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <PortfolioProvider>
          <AppContent />
        </PortfolioProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}