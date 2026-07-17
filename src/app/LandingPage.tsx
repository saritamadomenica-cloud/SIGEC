import { useNavigate } from "react-router";
import { motion } from "motion/react";
import {
  Shield, AlertTriangle, Radio, BarChart2, MapPin,
  Phone, Zap, ChevronRight,
} from "lucide-react";

const MONO = { fontFamily: "'JetBrains Mono', monospace" };
const COND = { fontFamily: "'Barlow Condensed', sans-serif" };

const PRIMARY = "#1565C0";
const BG_LIGHT = "#F5F7FA";
const TEXT_DARK = "#212121";
const SUCCESS = "#2E7D32";
const ERROR = "#D32F2F";

const features = [
  { Icon: AlertTriangle, title: "Reportes en Tiempo Real", desc: "Ciudadanos reportan emergencias desde su celular con GPS automático y seguimiento instantáneo.", color: ERROR },
  { Icon: Radio, title: "Centro de Operaciones", desc: "Coordinadores gestionan incidentes con mapa interactivo, asignación de unidades y alertas críticas.", color: PRIMARY },
  { Icon: BarChart2, title: "Panel Administrativo", desc: "Métricas, estadísticas y reportes detallados para la toma de decisiones operativas.", color: "#7B1FA2" },
  { Icon: MapPin, title: "Geolocalización GPS", desc: "Ubicación precisa de cada incidente para despacho rápido de unidades de emergencia.", color: SUCCESS },
  { Icon: Phone, title: "Accesibilidad Total", desc: "Texto grande, subtítulos visuales y lectura por voz para personas con discapacidad.", color: "#E65100" },
  { Icon: Zap, title: "Respuesta Inmediata", desc: "Sistema de alertas críticas que prioriza emergencias y reduce tiempos de atención.", color: "#F57C00" },
];

export default function LandingPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-white overflow-x-hidden">
      {/* ── Navbar ── */}
      <nav className="fixed top-0 inset-x-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-100 pt-[var(--sat,0px)]">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center" style={{ backgroundColor: PRIMARY }}>
              <Shield className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
            </div>
            <span className="text-base sm:text-lg font-bold tracking-[0.15em]" style={{ color: TEXT_DARK, ...COND }}>SIGEC</span>
          </div>
          <button
            type="button"
            onClick={() => navigate("/login")}
            className="px-3 sm:px-5 py-2 sm:py-2.5 rounded-full text-[10px] sm:text-xs font-semibold text-white transition-all hover:opacity-90"
            style={{ backgroundColor: PRIMARY, ...MONO }}
          >
            Iniciar Sesión
          </button>
        </div>
      </nav>

      {/* ── Hero ── */}
      <section className="relative pt-28 pb-16 sm:pt-32 sm:pb-24 md:pt-44 md:pb-36 px-4 sm:px-6" style={{ backgroundColor: PRIMARY }}>
        <div className="absolute inset-0 opacity-[0.04]" style={{ backgroundImage: "radial-gradient(circle at 1px 1px, white 1px, transparent 0)", backgroundSize: "32px 32px" }} />

        <div className="max-w-4xl mx-auto text-center relative z-10">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 border border-white/20 mb-8">
              <div className="w-2 h-2 rounded-full bg-[#4CAF50] animate-pulse" />
              <span className="text-[10px] text-white/80 tracking-widest font-semibold" style={MONO}>SISTEMA ACTIVO 24/7</span>
            </div>
          </motion.div>

          <motion.h1 initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.1 }} className="text-3xl sm:text-5xl md:text-7xl font-bold leading-[1.05] mb-6 text-white" style={{ ...COND, letterSpacing: "0.02em" }}>
            Sistema de Gestión de<br />Emergencias Ciudadanas
          </motion.h1>

          <motion.p initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.2 }} className="text-base md:text-lg max-w-xl mx-auto mb-10 leading-relaxed text-white/60" style={MONO}>
            Plataforma de coordinación en tiempo real para la gestión de incidentes urbanos.
          </motion.p>

          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.3 }}>
            <button type="button" onClick={() => navigate("/login")} className="group px-10 py-4 rounded-full bg-white font-bold text-sm flex items-center gap-3 mx-auto transition-all hover:shadow-lg hover:scale-[1.03]" style={{ color: PRIMARY, ...MONO }}>
              Acceder al Sistema
              <ChevronRight className="w-5 h-5 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </motion.div>
        </div>
      </section>

      {/* ── Stats ── */}
      <section className="border-y border-slate-100" style={{ backgroundColor: BG_LIGHT }}>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 grid grid-cols-2 md:grid-cols-4 gap-6 sm:gap-8">
          {[
            { value: "24/7", label: "Disponibilidad" },
            { value: "<5min", label: "Respuesta promedio" },
            { value: "100%", label: "Cobertura urbana" },
            { value: "3", label: "Roles de acceso" },
          ].map((stat, i) => (
            <motion.div key={stat.label} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, delay: i * 0.1 }} className="text-center">
              <p className="text-3xl md:text-4xl font-bold" style={{ color: PRIMARY, ...COND }}>{stat.value}</p>
              <p className="text-xs mt-1 text-slate-500" style={MONO}>{stat.label}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── Features ── */}
      <section className="py-14 sm:py-20 md:py-28 px-4 sm:px-6" style={{ backgroundColor: BG_LIGHT }}>
        <div className="max-w-6xl mx-auto">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-14">
            <span className="text-[10px] tracking-[0.3em] font-semibold" style={{ color: PRIMARY, ...MONO }}>FUNCIONALIDADES</span>
            <h2 className="text-3xl md:text-4xl font-bold mt-3" style={{ color: TEXT_DARK, ...COND }}>Todo lo que necesitás</h2>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {features.map((feat, i) => (
              <motion.div key={feat.title} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, delay: i * 0.08 }} className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300">
                <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4" style={{ backgroundColor: `${feat.color}12` }}>
                  <feat.Icon className="w-6 h-6" style={{ color: feat.color }} />
                </div>
                <h3 className="text-base font-bold mb-2" style={{ color: TEXT_DARK, ...COND }}>{feat.title}</h3>
                <p className="text-sm leading-relaxed text-slate-500" style={MONO}>{feat.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA Final ── */}
      <section className="py-14 sm:py-20 md:py-28 px-4 sm:px-6" style={{ backgroundColor: PRIMARY }}>
        <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="max-w-3xl mx-auto text-center">
          <h2 className="text-3xl md:text-5xl font-bold mb-5 text-white" style={{ ...COND }}>¿Listo para empezar?</h2>
          <p className="text-base mb-10 max-w-md mx-auto text-white/60" style={MONO}>Unite a la red de emergencias ciudadanas y ayudá a hacer tu ciudad más segura.</p>
          <button type="button" onClick={() => navigate("/login")} className="group px-10 py-5 rounded-full bg-white font-bold text-base flex items-center gap-3 mx-auto transition-all hover:shadow-lg hover:scale-[1.03]" style={{ color: PRIMARY, ...MONO }}>
            Acceder al Sistema
            <ChevronRight className="w-5 h-5 group-hover:translate-x-0.5 transition-transform" />
          </button>
        </motion.div>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t border-slate-200 py-8 px-4 sm:px-6 bg-white">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 sm:gap-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: PRIMARY }}>
              <Shield className="w-4 h-4 text-white" />
            </div>
            <span className="text-sm font-bold tracking-[0.15em] text-slate-400" style={COND}>SIGEC</span>
          </div>
          <div className="flex items-center gap-6">
            {["Términos", "Soporte", "Privacidad"].map((link) => (
              <a key={link} href="#" className="text-xs text-slate-400 hover:text-slate-600 transition-colors" style={MONO}>{link}</a>
            ))}
          </div>
          <p className="text-[10px] text-slate-300" style={MONO}>MUNICIPIO DE QUITO © 2026</p>
        </div>
      </footer>
    </div>
  );
}
