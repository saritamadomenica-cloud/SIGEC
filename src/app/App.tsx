import { useState, useEffect, useRef, useId } from "react";
import { BrowserRouter, Routes, Route, useNavigate } from "react-router";
import { motion, AnimatePresence } from "motion/react";
import {
  AlertTriangle, MapPin, Clock, Users, Radio, Send,
  Bell, Zap, Droplets, Car, Flame, Search,
  Shield, Eye, CheckCircle, Camera, Phone,
  BarChart2, FileText, LogOut, List, EyeOff, ShieldAlert,
  ChevronLeft, Home,
} from "lucide-react";
import LandingPage from "./LandingPage";

// ─── Types ───────────────────────────────────────────────────────────────────

type Severity   = "CRÍTICO" | "MODERADO" | "BAJO";
type IncidentType = "inundación" | "accidente" | "corte_luz" | "incendio" | "disturbio" | "robo";
type Status     = "activo" | "en_proceso" | "resuelto";
type Role       = "coordinador" | "ciudadano" | "administrador";
type FilterLevel = Severity | "TODOS";
type MobileTab  = "lista" | "mapa" | "detalle";
type AccountProvider = "google" | "icloud";

interface TimelineEntry { time: string; action: string; actor: string; }
interface Incident {
  id: string; type: IncidentType; title: string; description: string;
  location: string; severity: Severity; status: Status;
  reportedBy: string; reportedAt: string; assignedUnit?: string;
  coords: { x: number; y: number }; timeline: TimelineEntry[]; affectedCount: number;
}

interface NotificationItem {
  id: string;
  title: string;
  message: string;
  time: string;
  read: boolean;
  tone: "info" | "warning" | "success";
}

// ─── Data ────────────────────────────────────────────────────────────────────

const INITIAL_NOTIFICATIONS: Record<Role, NotificationItem[]> = {
  ciudadano: [
    { id: "cit-1", title: "Reporte recibido", message: "Tu alerta fue registrada y enviada a la central.", time: "Hace 2 min", read: false, tone: "success" },
    { id: "cit-2", title: "Unidad asignada", message: "Se despachó una unidad cercana a tu zona.", time: "Hace 8 min", read: false, tone: "info" },
    { id: "cit-3", title: "Estado actualizado", message: "La situación fue actualizada por el operador.", time: "Hace 15 min", read: true, tone: "warning" },
  ],
  coordinador: [
    { id: "coord-1", title: "Alerta crítica", message: "Hay un incidente con prioridad alta en seguimiento.", time: "Hace 1 min", read: false, tone: "warning" },
    { id: "coord-2", title: "Unidad despachada", message: "Una unidad fue asignada al punto reportado.", time: "Hace 5 min", read: false, tone: "info" },
    { id: "coord-3", title: "Resumen operativo", message: "Revisa el estado del mapa operativo actualizado.", time: "Hace 12 min", read: true, tone: "success" },
  ],
  administrador: [
    { id: "admin-1", title: "Acceso pendiente", message: "Se solicitó revisión de un nuevo registro institucional.", time: "Hace 3 min", read: false, tone: "warning" },
    { id: "admin-2", title: "Panel actualizado", message: "Se actualizaron los indicadores del sistema.", time: "Hace 10 min", read: false, tone: "info" },
    { id: "admin-3", title: "Operación estable", message: "La plataforma registró una mejora reciente en la respuesta.", time: "Hace 22 min", read: true, tone: "success" },
  ],
};

const INCIDENTS: Incident[] = [
  {
    id: "INC-2847", type: "inundación", title: "Inundación Av. Corrientes",
    description: "Desborde de alcantarilla en cruce con calle Perú. Agua cubre 40 cm en calzada. Vehículos varados.",
    location: "Av. Corrientes 1240, Sector B-3", severity: "CRÍTICO", status: "activo",
    reportedBy: "Valentina Morales", reportedAt: "14:23", assignedUnit: "Unidad Hidrológica 03",
    coords: { x: 42, y: 38 }, affectedCount: 340,
    timeline: [
      { time: "14:23", action: "Reporte ciudadano recibido vía app", actor: "Sistema" },
      { time: "14:25", action: "Incidente verificado y clasificado CRÍTICO", actor: "Coord. Ramírez" },
      { time: "14:31", action: "Unidad Hidrológica 03 despachada", actor: "Coord. Ramírez" },
      { time: "14:45", action: "Unidad en desplazamiento — ETA 8 min", actor: "UH-03" },
    ],
  },
  {
    id: "INC-2846", type: "accidente", title: "Choque múltiple Autopista 25",
    description: "3 vehículos involucrados. Carril norte bloqueado. Peritos en camino. Sin heridos graves.",
    location: "Autopista 25, km 14.3 Norte", severity: "MODERADO", status: "en_proceso",
    reportedBy: "Carlos Benavídez", reportedAt: "13:58", assignedUnit: "Patrulla 12-B",
    coords: { x: 68, y: 22 }, affectedCount: 120,
    timeline: [
      { time: "13:58", action: "Reporte de accidente recibido", actor: "Sistema" },
      { time: "14:02", action: "Patrulla 12-B despachada", actor: "Coord. Vega" },
      { time: "14:18", action: "Unidad en escena — carril norte cortado", actor: "P-12B" },
      { time: "14:29", action: "Grúa solicitada — ETA 20 min", actor: "P-12B" },
    ],
  },
  {
    id: "INC-2845", type: "corte_luz", title: "Corte eléctrico Barrio Norte",
    description: "Sin suministro en 8 manzanas. Transformador dañado. Afecta semáforos y adultos mayores.",
    location: "Sector D-7, Barrio Norte", severity: "MODERADO", status: "en_proceso",
    reportedBy: "Ana Pereyra", reportedAt: "13:12", assignedUnit: "Equipo EDESA Norte",
    coords: { x: 28, y: 55 }, affectedCount: 1840,
    timeline: [
      { time: "13:12", action: "Reporte de corte masivo recibido", actor: "Sistema" },
      { time: "13:20", action: "Coordinación iniciada con distribuidora", actor: "Coord. Ramírez" },
      { time: "13:45", action: "Equipo técnico EDESA despachado", actor: "Coord. Ramírez" },
      { time: "14:10", action: "Equipo en escena — reparación en curso", actor: "EDESA-N" },
    ],
  },
  {
    id: "INC-2844", type: "incendio", title: "Incendio estructural Pasaje Lima",
    description: "Edificio 3 plantas con humo en planta baja. Posible cortocircuito. 12 familias evacuadas.",
    location: "Pasaje Lima 445, Planta Baja", severity: "CRÍTICO", status: "activo",
    reportedBy: "Roberto Cáceres", reportedAt: "14:51", assignedUnit: "Bomberos Cuartel 4",
    coords: { x: 55, y: 62 }, affectedCount: 45,
    timeline: [
      { time: "14:51", action: "Alarma de incendio recibida", actor: "Sistema" },
      { time: "14:52", action: "Bomberos Cuartel 4 alertados", actor: "Coord. Vega" },
      { time: "14:55", action: "Evacuación preventiva iniciada", actor: "Coord. Vega" },
    ],
  },
  {
    id: "INC-2843", type: "accidente", title: "Árbol caído Parque Central",
    description: "Árbol derribado sobre senda peatonal. Sin heridos. Paso bloqueado.",
    location: "Parque Central, Sector B", severity: "BAJO", status: "resuelto",
    reportedBy: "María Suárez", reportedAt: "11:34",
    coords: { x: 75, y: 68 }, affectedCount: 0,
    timeline: [
      { time: "11:34", action: "Reporte ciudadano recibido", actor: "Sistema" },
      { time: "11:40", action: "Cuadrilla de mantenimiento despachada", actor: "Coord. Ramírez" },
      { time: "12:15", action: "Árbol removido — paso habilitado", actor: "Mant-02" },
      { time: "12:18", action: "Incidente cerrado", actor: "Coord. Ramírez" },
    ],
  },
  {
    id: "INC-2842", type: "disturbio", title: "Concentración Plaza San Martín",
    description: "Manifestación no autorizada. ~80 personas. Corte parcial de tránsito. Sin violencia.",
    location: "Plaza San Martín, acceso norte", severity: "BAJO", status: "en_proceso",
    reportedBy: "Jorge Medina", reportedAt: "12:45", assignedUnit: "Comisaría 5ta",
    coords: { x: 20, y: 30 }, affectedCount: 80,
    timeline: [
      { time: "12:45", action: "Reporte de concentración recibido", actor: "Sistema" },
      { time: "12:52", action: "Patrulla de custodia despachada", actor: "Coord. Vega" },
      { time: "13:10", action: "Situación estable — seguimiento activo", actor: "Com-5ta" },
    ],
  },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

function sevStyle(s: Severity) {
  if (s === "CRÍTICO")  return { bg: "bg-[#F44336]", text: "text-[#F44336]", dot: "#F44336", lightBg: "#FFEBEE", badgeCls: "bg-[#FFEBEE] text-[#F44336] border-[#F44336]", label: "CRÍTICO" };
  if (s === "MODERADO") return { bg: "bg-[#FFC107]", text: "text-[#E65100]", dot: "#FFC107", lightBg: "#FFF8E1", badgeCls: "bg-[#FFF8E1] text-[#E65100] border-[#FFC107]", label: "MODERADO" };
  return                       { bg: "bg-[#4CAF50]", text: "text-[#2E7D32]", dot: "#4CAF50", lightBg: "#E8F5E9", badgeCls: "bg-[#E8F5E9] text-[#2E7D32] border-[#4CAF50]", label: "BAJO" };
}

function statusCfg(s: Status) {
  if (s === "activo")     return { label: "ACTIVO",     bgCls: "bg-[#FFEBEE] text-[#F44336]" };
  if (s === "en_proceso") return { label: "EN PROCESO", bgCls: "bg-[#FFF8E1] text-[#E65100]" };
  return                         { label: "RESUELTO",   bgCls: "bg-[#E8F5E9] text-[#2E7D32]" };
}

const TYPE_ICONS: Record<IncidentType, React.ElementType> = {
  inundación: Droplets, accidente: Car, corte_luz: Zap, incendio: Flame, disturbio: AlertTriangle, robo: ShieldAlert,
};

// Types that trigger auto-GPS-send (too serious for a form)
const GRAVE_TYPES = new Set<IncidentType>(["accidente", "incendio", "robo"]);

const MONO = { fontFamily: "'JetBrains Mono', monospace" };
const COND = { fontFamily: "'Barlow Condensed', sans-serif" };
const GOB_EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@(?:[a-zA-Z0-9-]+\.)+gob\.ec$/i;
const DOMAIN_COM_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.com$/i;

function isValidIdentityCard(value: string) {
  const normalized = value.trim();
  return /^\d{1,10}$/.test(normalized);
}

// Text-to-speech helper — reads a screen description aloud (audio accessibility).
// Voices load asynchronously in Chrome, so we cache them and refresh on change.
let cachedVoices: SpeechSynthesisVoice[] = [];
function refreshVoices() {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  const voices = window.speechSynthesis.getVoices();
  if (voices.length) cachedVoices = voices;
}
if (typeof window !== "undefined" && window.speechSynthesis) {
  refreshVoices();
  window.speechSynthesis.addEventListener("voiceschanged", refreshVoices);
}

function pickSpanishVoice() {
  const voices = cachedVoices.length ? cachedVoices : (typeof window !== "undefined" ? window.speechSynthesis?.getVoices() ?? [] : []);
  return (
    voices.find(v => v.lang?.toLowerCase() === "es-es") ||
    voices.find(v => v.lang?.toLowerCase().startsWith("es")) ||
    null
  );
}

function notifySpeechIssue(reason: string) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("sigec-speech-error", { detail: reason }));
}

function runSpeak(text: string) {
  const synth = window.speechSynthesis;
  synth.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "es-ES";
  utterance.rate = 0.98;
  const voice = pickSpanishVoice();
  if (voice) utterance.voice = voice;
  utterance.onerror = (e: SpeechSynthesisErrorEvent) => {
    if (e.error && e.error !== "interrupted" && e.error !== "canceled") notifySpeechIssue(e.error);
  };
  // Chrome sometimes leaves the queue paused; resume before speaking.
  synth.resume();
  synth.speak(utterance);
}

function speakText(text: string) {
  if (typeof window === "undefined") return;
  const synth = window.speechSynthesis;
  if (!synth) { notifySpeechIssue("unsupported"); return; }

  // Voices can load asynchronously in Chrome; if none are ready yet, wait for
  // the voiceschanged event, and warn the user if none ever appear.
  if (synth.getVoices().length === 0 && cachedVoices.length === 0) {
    let done = false;
    const onVoices = () => {
      if (done) return;
      done = true;
      synth.removeEventListener("voiceschanged", onVoices);
      refreshVoices();
      runSpeak(text);
    };
    synth.addEventListener("voiceschanged", onVoices);
    window.setTimeout(() => {
      if (done) return;
      done = true;
      synth.removeEventListener("voiceschanged", onVoices);
      if (synth.getVoices().length > 0) runSpeak(text);
      else notifySpeechIssue("no-voices");
    }, 1500);
    return;
  }

  runSpeak(text);
}

function stopSpeech() {
  if (typeof window === "undefined") return;
  window.speechSynthesis?.cancel();
}

function useIsMobile() {
  const [mobile, setMobile] = useState(typeof window !== "undefined" ? window.innerWidth < 768 : false);
  useEffect(() => {
    const fn = () => setMobile(window.innerWidth < 768);
    window.addEventListener("resize", fn);
    return () => window.removeEventListener("resize", fn);
  }, []);
  return mobile;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// ▌ MASTER COMPONENT 1 — PrimaryButton
// ▌ Variants: Default · Hover · Pressed · Disabled · Loading
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

interface PrimaryButtonProps {
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  loading?: boolean;
  type?: "button" | "submit";
  icon?: React.ElementType;
  variant?: "primary" | "secondary";
  fullWidth?: boolean;
}

function PrimaryButton({
  children, onClick, disabled = false, loading = false,
  type = "button", icon: Icon, variant = "primary", fullWidth = true,
}: PrimaryButtonProps) {
  const isDisabled = disabled || loading;

  const variantCls = variant === "primary"
    ? isDisabled
      ? "bg-[#CFD8DC] text-white shadow-none cursor-not-allowed"
      : "bg-[#0D47A1] text-white shadow-[0_2px_8px_rgba(13,71,161,0.30)] hover:bg-[#0A3D8F] hover:shadow-[0_4px_16px_rgba(13,71,161,0.40)] active:bg-[#082E5F] active:shadow-[0_1px_4px_rgba(13,71,161,0.20)] active:scale-[0.985]"
    : isDisabled
      ? "bg-white border border-[#ECEFF1] text-[#37474F] cursor-not-allowed"
      : "bg-white border border-[#CFD8DC] text-[#37474F] shadow-sm hover:border-[#90A4AE] hover:shadow-md active:bg-[#F5F7FA] active:scale-[0.985]";

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={isDisabled}
      className={`${fullWidth ? "w-full" : ""} h-12 flex items-center justify-center gap-2.5 rounded-lg text-sm tracking-widest font-semibold select-none transition-all duration-150 ease-out ${variantCls}`}
      style={COND}
    >
      {loading ? (
        <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
      ) : Icon ? (
        <Icon className="w-4 h-4" />
      ) : null}
      {loading ? "VERIFICANDO..." : children}
    </button>
  );
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// ▌ MASTER COMPONENT 2 — FormInput
// ▌ Variants: Default · Focused · Error
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

interface FormInputProps {
  label: string;
  type?: "text" | "email" | "password";
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  error?: string;
  hint?: string;
}

function FormInput({ label, type = "text", value, onChange, placeholder, error, hint }: FormInputProps) {
  const [focused, setFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const inputId = useId();
  const errorId = useId();

  const borderCls = error
    ? "border-[#F44336] shadow-[0_0_0_3px_rgba(244,67,54,0.10)]"
    : focused
    ? "border-[#1565C0] shadow-[0_0_0_3px_rgba(21,101,192,0.10)]"
    : "border-[#ECEFF1] shadow-none";

  return (
    <div>
      <label htmlFor={inputId} className="block text-[8px] text-[#37474F] tracking-widest mb-1.5 select-none" style={MONO}>
        {label}
      </label>

      {/* Input wrapper — state drives border + ring */}
      <div className={`flex items-center gap-2 bg-white border rounded-lg px-3 py-3 transition-all duration-150 ${borderCls}`}>
        <input
          id={inputId}
          type={type === "password" && showPassword ? "text" : type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={placeholder}
          className="flex-1 bg-transparent text-xs text-[#212121] placeholder:text-[#37474F] outline-none min-w-0"
          style={MONO}
          aria-describedby={error ? errorId : undefined}
          aria-invalid={!!error}
        />
        {type === "password" && (
          <button type="button" onClick={() => setShowPassword((p) => !p)} className="shrink-0 text-[#37474F] hover:text-[#37474F] transition-colors" aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}>
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        )}
      </div>

      {/* Error message — animates in */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -4, height: 0 }}
            animate={{ opacity: 1, y: 0, height: "auto" }}
            exit={{ opacity: 0, y: -4, height: 0 }}
            transition={{ duration: 0.15 }}
            className="overflow-hidden"
          >
            <div className="mt-1.5 flex items-center gap-1.5">
              <AlertTriangle className="w-3 h-3 text-[#F44336] shrink-0" />
              <p id={errorId} className="text-[9px] text-[#F44336]" style={MONO}>{error}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {hint && !error && (
        <p className="mt-1 text-[9px] text-[#37474F]" style={MONO}>{hint}</p>
      )}
    </div>
  );
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// ▌ MASTER COMPONENT 3 — RoleCard
// ▌ Variants: Default · Hover · Selected
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

interface RoleCardProps {
  value: Role;
  label: string;
  sub: string;
  Icon: React.ElementType;
  isSelected: boolean;
  onClick: () => void;
}

function RoleCard({ label, sub, Icon, isSelected, onClick }: RoleCardProps) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileTap={{ scale: 0.95 }}
      transition={{ type: "spring", stiffness: 400, damping: 20 }}
      className={`relative p-3 border rounded-xl flex flex-col items-center gap-1.5 transition-colors duration-150 w-full ${
        isSelected
          ? "border-[#1565C0] bg-[#E3EAF6] shadow-md"
          : "border-[#ECEFF1] bg-white hover:border-[#90A4AE] hover:shadow-sm"
      }`}
    >
      {/* Selected checkmark */}
      <AnimatePresence>
        {isSelected && (
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            transition={{ type: "spring", stiffness: 500, damping: 25 }}
            className="absolute top-2 right-2 w-4 h-4 bg-[#1565C0] rounded-full flex items-center justify-center"
          >
            <CheckCircle className="w-3 h-3 text-white" />
          </motion.div>
        )}
      </AnimatePresence>

      <Icon className={`w-5 h-5 transition-colors duration-150 ${isSelected ? "text-[#1565C0]" : "text-[#37474F]"}`} />
      <span className={`text-[10px] font-bold leading-tight transition-colors duration-150 ${isSelected ? "text-[#1565C0]" : "text-[#37474F]"}`} style={COND}>
        {label}
      </span>
      <span className={`text-[8px] leading-tight text-center transition-colors duration-150 ${isSelected ? "text-[#5C8BC2]" : "text-[#37474F]"}`} style={MONO}>
        {sub}
      </span>
    </motion.button>
  );
}

// ─── Shared auth left panel ──────────────────────────────────────────────────

function AuthLeftPanel({ onGoHome }: { onGoHome?: () => void } = {}) {
  return (
    <aside className="hidden md:flex w-80 bg-[#1565C0] flex-col p-10 shrink-0 justify-between" aria-label="Información del sistema">
      <div>
        <button type="button" onClick={onGoHome} className="flex items-center gap-3 mb-10 hover:opacity-80 transition-opacity" aria-label="Volver al inicio">
          <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
            <Shield className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="text-xl font-bold text-white tracking-widest" style={COND}>SIGEC</div>
            <div className="text-[8px] text-blue-200" style={MONO}>v2.4.1</div>
          </div>
        </button>
        <h2 className="text-3xl font-bold text-white leading-tight mb-4" style={COND}>
          Sistema de Gestión de Emergencias Ciudadanas
        </h2>
        <p className="text-sm text-blue-200 leading-relaxed">
          Plataforma de coordinación en tiempo real para la gestión de incidentes urbanos.
        </p>
      </div>
      <div className="space-y-3">
        {[{ dot: "#F44336", label: "Emergencias críticas" }, { dot: "#FFC107", label: "Incidentes en proceso" }, { dot: "#4CAF50", label: "Casos resueltos" }].map((item) => (
          <div key={item.label} className="flex items-center gap-2.5">
            <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: item.dot }} />
            <span className="text-xs text-blue-200">{item.label}</span>
          </div>
        ))}
        <p className="text-[8px] text-blue-300/50 pt-4" style={MONO}>MUNICIPIO DE QUITO</p>
      </div>
    </aside>
  );
}

function AuthMobileLogo({ onGoHome }: { onGoHome?: () => void } = {}) {
  return (
    <button type="button" onClick={onGoHome} className="flex md:hidden items-center gap-2.5 mb-4 sm:mb-8 hover:opacity-80 transition-opacity" aria-label="Volver al inicio">
      <div className="w-9 h-9 sm:w-10 sm:h-10 bg-[#1565C0] flex items-center justify-center rounded-lg">
        <Shield className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
      </div>
      <div>
        <div className="text-base sm:text-lg font-bold text-[#1565C0] tracking-widest" style={COND}>SIGEC</div>
        <div className="text-[7px] sm:text-[8px] text-[#37474F]" style={MONO}>GESTIÓN DE EMERGENCIAS</div>
      </div>
    </button>
  );
}

function AccessibilityToolbar({
  accessibilityEnhanced,
  onToggleAccessibility,
  hearingImpaired,
  onToggleHearingImpaired,
  speechEnabled,
  onToggleSpeech,
}: {
  accessibilityEnhanced: boolean;
  onToggleAccessibility: () => void;
  hearingImpaired: boolean;
  onToggleHearingImpaired: () => void;
  speechEnabled: boolean;
  onToggleSpeech: () => void;
}) {
  return (
    <div className="mb-4 flex flex-nowrap gap-1.5 sm:gap-2 overflow-x-auto pb-1 -mx-1 px-1">
      <button
        type="button"
        onClick={onToggleAccessibility}
        className={`shrink-0 rounded-full border px-2.5 sm:px-3 py-1.5 sm:py-2 text-[8px] sm:text-[9px] font-semibold tracking-widest transition-all ${accessibilityEnhanced ? "border-[#1565C0] bg-[#E3EAF6] text-[#1565C0]" : "border-[#ECEFF1] bg-white text-[#37474F]"}`}
        style={MONO}
      >
        {accessibilityEnhanced ? "TEXTO NORMAL" : "TEXTO GRANDE"}
      </button>
      <button
        type="button"
        onClick={onToggleHearingImpaired}
        className={`shrink-0 rounded-full border px-2.5 sm:px-3 py-1.5 sm:py-2 text-[8px] sm:text-[9px] font-semibold tracking-widest transition-all ${hearingImpaired ? "border-[#1565C0] bg-[#E3EAF6] text-[#1565C0]" : "border-[#ECEFF1] bg-white text-[#37474F]"}`}
        style={MONO}
      >
        {hearingImpaired ? "SUBTÍTULOS ON" : "SUBTÍTULOS OFF"}
      </button>
      <button
        type="button"
        onClick={onToggleSpeech}
        className={`shrink-0 rounded-full border px-2.5 sm:px-3 py-1.5 sm:py-2 text-[8px] sm:text-[9px] font-semibold tracking-widest transition-all ${speechEnabled ? "border-[#1565C0] bg-[#E3EAF6] text-[#1565C0]" : "border-[#ECEFF1] bg-white text-[#37474F]"}`}
        style={MONO}
      >
        {speechEnabled ? "AUDIO ON" : "AUDIO OFF"}
      </button>
    </div>
  );
}

// ─── Role Select Screen ───────────────────────────────────────────────────────
// Entry point: user picks their role, then goes to the appropriate login

type AuthScreen = "select" | "ciudadano" | "coordinador" | "administrador";

function RoleSelectScreen({ onSelect, onGoHome, accessibilityEnhanced, onToggleAccessibility, hearingImpaired, onToggleHearingImpaired, speechEnabled, onToggleSpeech }: { onSelect: (screen: AuthScreen) => void; onGoHome: () => void; accessibilityEnhanced: boolean; onToggleAccessibility: () => void; hearingImpaired: boolean; onToggleHearingImpaired: () => void; speechEnabled: boolean; onToggleSpeech: () => void }) {
  const options: { screen: AuthScreen; label: string; sub: string; desc: string; Icon: React.ElementType; color: string }[] = [
    { screen: "ciudadano",     label: "Ciudadano",     sub: "Reportar incidentes",   desc: "Registrá y seguí incidentes en tu zona. Acceso libre.", Icon: Phone,     color: "#2196F3" },
    { screen: "coordinador",   label: "Coordinador",   sub: "Centro de Operaciones", desc: "Panel de comando en tiempo real. Requiere código de acceso.", Icon: Radio,     color: "#1565C0" },
    { screen: "administrador", label: "Administrador", sub: "Panel de gestión",       desc: "Estadísticas y gestión completa. Requiere código de acceso.", Icon: BarChart2, color: "#7B1FA2" },
  ];

  return (
    <div className="flex min-h-screen h-full bg-white overflow-hidden">
      <AuthLeftPanel onGoHome={onGoHome} />
      <main className="flex-1 flex flex-col items-center justify-start md:justify-center p-4 sm:p-6 bg-[#F5F7FA] overflow-y-auto" aria-label="Contenido principal">
        <AuthMobileLogo onGoHome={onGoHome} />
        <div className="w-full max-w-sm py-4 md:py-0">
          <AccessibilityToolbar accessibilityEnhanced={accessibilityEnhanced} onToggleAccessibility={onToggleAccessibility} hearingImpaired={hearingImpaired} onToggleHearingImpaired={onToggleHearingImpaired} speechEnabled={speechEnabled} onToggleSpeech={onToggleSpeech} />
          {hearingImpaired && (
            <div className="app-a11y-banner mb-4 rounded-lg border border-[#1565C0] bg-[#E3EAF6] p-3">
              <p className="text-[9px] font-semibold text-[#1565C0]" style={MONO}>SUBTÍTULOS VISUALES ACTIVADOS</p>
              <p className="mt-1 text-[9px] text-[#1565C0]" style={MONO}>Las alertas y mensajes aparecerán como texto en pantalla.</p>
            </div>
          )}
          <h1 className="text-2xl font-bold text-[#212121] mb-1" style={COND}>¿Cómo deseas acceder?</h1>
          <p className="text-xs text-[#424242] mb-7" style={MONO}>Seleccioná el tipo de acceso que corresponde a tu rol</p>
          <div className="space-y-3">
            {options.map((opt) => (
              <motion.button
                key={opt.screen}
                type="button"
                whileTap={{ scale: 0.985 }}
                onClick={() => onSelect(opt.screen)}
                className="w-full text-left p-4 bg-white border border-[#ECEFF1] rounded-xl hover:border-[#90A4AE] hover:shadow-md transition-all duration-150 flex items-center gap-4 group"
              >
                <div className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0 transition-colors duration-150" style={{ backgroundColor: `${opt.color}15` }}>
                  <opt.Icon className="w-5 h-5" style={{ color: opt.color }} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="text-sm font-bold text-[#212121]" style={COND}>{opt.label}</span>
                    <span className="text-[8px] px-1.5 py-0.5 rounded-full" style={{ backgroundColor: `${opt.color}15`, color: opt.color, ...MONO }}>{opt.sub}</span>
                  </div>
                  <p className="text-[10px] text-[#37474F] leading-snug" style={MONO}>{opt.desc}</p>
                </div>
                <div className="text-[#37474F] group-hover:text-[#37474F] transition-colors shrink-0">›</div>
              </motion.button>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}

// ─── Citizen Login Screen ──────────────────────────────────────────────────────
// Only shows ciudadano role — no access to other systems

function CitizenLoginScreen({ onBack, onLogin, accessibilityEnhanced, onToggleAccessibility, hearingImpaired, onToggleHearingImpaired, speechEnabled, onToggleSpeech }: { onBack: () => void; onLogin: (name: string) => void; accessibilityEnhanced: boolean; onToggleAccessibility: () => void; hearingImpaired: boolean; onToggleHearingImpaired: () => void; speechEnabled: boolean; onToggleSpeech: () => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [accountProvider, setAccountProvider] = useState<AccountProvider | "">("google");
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [loading, setLoading] = useState(false);

  function validate() {
    let valid = true;
    if (!email.trim()) { setEmailError("El correo es obligatorio"); valid = false; }
    else if (!DOMAIN_COM_REGEX.test(email.trim().toLowerCase())) { setEmailError("El correo debe usar formato usuario@dominio.com"); valid = false; }
    else setEmailError("");
    if (!password.trim()) { setPasswordError("La contraseña es obligatoria"); valid = false; }
    else if (password.length > 10) { setPasswordError("Máximo 10 caracteres"); valid = false; }
    else if (!/[A-Z]/.test(password)) { setPasswordError("Debe incluir al menos una mayúscula"); valid = false; }
    else if (!/[^A-Za-z0-9]/.test(password)) { setPasswordError("Debe incluir al menos un carácter especial"); valid = false; }
    else setPasswordError("");
    return valid;
  }

  function handleProviderSelect(provider: AccountProvider) {
    setAccountProvider(provider);
    if (provider === "google") {
      window.open("https://mail.google.com", "_blank", "noopener,noreferrer");
    } else {
      window.open("https://www.icloud.com", "_blank", "noopener,noreferrer");
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    setTimeout(() => {
      const raw = email.split("@")[0].replace(/[._-]/g, " ");
      const name = raw.split(" ").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
      onLogin(name);
    }, 900);
  }

  return (
    <div className="flex min-h-screen h-full bg-white overflow-hidden">
      <AuthLeftPanel onGoHome={onBack} />
      <main className="flex-1 flex flex-col items-center justify-start md:justify-center p-4 sm:p-6 bg-[#F5F7FA] overflow-y-auto" aria-label="Acceso ciudadano">
        <AuthMobileLogo onGoHome={onBack} />
        <div className="w-full max-w-sm py-4 md:py-0">
          <button type="button" onClick={onBack} className="flex items-center gap-1.5 text-[9px] text-[#37474F] hover:text-[#37474F] transition-colors mb-5 border border-[#ECEFF1] rounded-lg px-3 py-2 bg-white hover:bg-[#F5F7FA] font-semibold" style={MONO}>
            <ChevronLeft className="w-3.5 h-3.5" /> VOLVER
          </button>

          {/* Role badge — only ciudadano, non-selectable */}
          <div className="flex items-center gap-3 mb-6 p-3 bg-[#E3F2FD] border border-[#BBDEFB] rounded-xl">
            <div className="w-8 h-8 bg-[#2196F3]/15 rounded-lg flex items-center justify-center shrink-0">
              <Phone className="w-4 h-4 text-[#2196F3]" />
            </div>
            <div>
              <p className="text-xs font-bold text-[#1565C0]" style={COND}>Ciudadano</p>
              <p className="text-[9px] text-[#1976D2]" style={MONO}>Acceso para reportar incidentes</p>
            </div>
          </div>

          <AccessibilityToolbar accessibilityEnhanced={accessibilityEnhanced} onToggleAccessibility={onToggleAccessibility} hearingImpaired={hearingImpaired} onToggleHearingImpaired={onToggleHearingImpaired} speechEnabled={speechEnabled} onToggleSpeech={onToggleSpeech} />
          {hearingImpaired && (
            <div className="app-a11y-banner mb-4 rounded-lg border border-[#1565C0] bg-[#E3EAF6] p-3">
              <p className="text-[9px] font-semibold text-[#1565C0]" style={MONO}>SUBTÍTULOS VISUALES ACTIVADOS</p>
              <p className="mt-1 text-[9px] text-[#1565C0]" style={MONO}>Las alertas pasarán a mostrarse como mensajes visibles.</p>
            </div>
          )}
          <h1 className="text-2xl font-bold text-[#212121] mb-1" style={COND}>Registrarse / Ingresar</h1>
          <p className="text-xs text-[#424242] mb-6" style={MONO}>Completá tus datos para acceder al sistema ciudadano</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <p className="block text-[8px] text-[#37474F] tracking-widest mb-1.5 select-none" style={MONO}>CUENTA DE ACCESO</p>
              <div className="grid grid-cols-2 gap-2" role="group" aria-label="Cuenta de acceso">
                {(["google", "icloud"] as AccountProvider[]).map((provider) => (
                  <button
                    key={provider}
                    type="button"
                    onClick={() => handleProviderSelect(provider)}
                    aria-pressed={accountProvider === provider}
                    aria-label={provider === "google" ? "Iniciar sesión con Google" : "Iniciar sesión con iCloud"}
                    className={`rounded-lg border px-3 py-2 text-[9px] font-semibold transition-all ${accountProvider === provider ? "border-[#1565C0] bg-[#E3EAF6] text-[#1565C0]" : "border-[#ECEFF1] bg-white text-[#37474F]"}`}
                    style={MONO}
                  >
                    {provider === "google" ? "GOOGLE" : "ICLOUD"}
                  </button>
                ))}
              </div>
            </div>
            <FormInput label="CORREO ELECTRÓNICO" type="email" value={email}
              onChange={(v) => { setEmail(v); setEmailError(""); }}
              placeholder="usuario@dominio.com" error={emailError} />
            <FormInput label="CONTRASEÑA" type="password" value={password}
              onChange={(v) => { setPassword(v); setPasswordError(""); }}
              placeholder="••••••••" error={passwordError}
              hint="Modo demo: cualquier contraseña de 4+ caracteres" />
            <PrimaryButton type="submit" icon={Phone} loading={loading}>
              INGRESAR COMO CIUDADANO
            </PrimaryButton>
          </form>
        </div>
      </main>
    </div>
  );
}

// ─── Staff Login Screen ───────────────────────────────────────────────────────
// Coordinador / Administrador — requires special access code

const STAFF_CODES: Record<"coordinador" | "administrador", string> = {
  coordinador:   "COORD-2024",
  administrador: "ADMIN-2024",
};

function StaffLoginScreen({
  role, onBack, onLogin, accessibilityEnhanced, onToggleAccessibility, hearingImpaired, onToggleHearingImpaired, speechEnabled, onToggleSpeech,
}: {
  role: "coordinador" | "administrador";
  onBack: () => void;
  onLogin: (name: string) => void;
  accessibilityEnhanced: boolean;
  onToggleAccessibility: () => void;
  hearingImpaired: boolean;
  onToggleHearingImpaired: () => void;
  speechEnabled: boolean;
  onToggleSpeech: () => void;
}) {
  const [mode, setMode] = useState<"login" | "registro">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [identityCard, setIdentityCard] = useState("");
  const [accountProvider, setAccountProvider] = useState<AccountProvider | "">("google");
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [codeError, setCodeError] = useState("");
  const [identityCardError, setIdentityCardError] = useState("");
  const [accountProviderError, setAccountProviderError] = useState("");
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [generatedCode, setGeneratedCode] = useState<string | null>(null);
  const [generatedCodeExpiresAt, setGeneratedCodeExpiresAt] = useState<number | null>(null);
  const [countdownText, setCountdownText] = useState("");
  const [registrationMessage, setRegistrationMessage] = useState("");

  const isCoord = role === "coordinador";
  const RoleIcon = isCoord ? Radio : BarChart2;
  const roleLabel = isCoord ? "Coordinador" : "Administrador";
  const roleColor = isCoord ? "#1565C0" : "#7B1FA2";
  const roleBg    = isCoord ? "#E3EAF6"  : "#F3E5F5";
  const roleSub   = isCoord ? "Centro de Operaciones" : "Panel de gestión";

  useEffect(() => {
    if (!generatedCodeExpiresAt) return;
    const updateCountdown = () => {
      const remaining = generatedCodeExpiresAt - Date.now();
      if (remaining <= 0) {
        setCountdownText("Código expirado");
        setGeneratedCode(null);
        setGeneratedCodeExpiresAt(null);
        return;
      }
      const minutes = Math.floor(remaining / 60000).toString().padStart(2, "0");
      const seconds = Math.floor((remaining % 60000) / 1000).toString().padStart(2, "0");
      setCountdownText(`Código vigente por ${minutes}:${seconds}`);
    };
    updateCountdown();
    const intervalId = window.setInterval(updateCountdown, 1000);
    return () => window.clearInterval(intervalId);
  }, [generatedCodeExpiresAt]);

  function validateLogin() {
    let valid = true;
    if (!email.trim()) { setEmailError("El correo es obligatorio"); valid = false; }
    else if (!GOB_EMAIL_REGEX.test(email.trim().toLowerCase())) { setEmailError("El correo debe terminar en .gob.ec"); valid = false; }
    else setEmailError("");
    if (!password.trim()) { setPasswordError("La contraseña es obligatoria"); valid = false; }
    else if (password.length > 10) { setPasswordError("Máximo 10 caracteres"); valid = false; }
    else if (!/[A-Z]/.test(password)) { setPasswordError("Debe incluir al menos una mayúscula"); valid = false; }
    else if (!/[^A-Za-z0-9]/.test(password)) { setPasswordError("Debe incluir al menos un carácter especial"); valid = false; }
    else setPasswordError("");
    const normalizedCode = code.trim().toUpperCase();
    const generatedMatches = generatedCode && generatedCodeExpiresAt && Date.now() <= generatedCodeExpiresAt && normalizedCode === generatedCode.toUpperCase();
    const defaultMatches = normalizedCode === STAFF_CODES[role].toUpperCase();
    if (!code.trim()) { setCodeError("El código de acceso es obligatorio"); valid = false; }
    else if (!generatedMatches && !defaultMatches) {
      setCodeError(generatedCodeExpiresAt && Date.now() > generatedCodeExpiresAt ? "El código expiró. Solicita uno nuevo." : "Código de acceso incorrecto");
      valid = false;
    } else setCodeError("");
    return valid;
  }

  function validateRegistration() {
    let valid = true;
    if (!identityCard.trim()) { setIdentityCardError("La cédula es obligatoria"); valid = false; }
    else if (!isValidIdentityCard(identityCard)) { setIdentityCardError("Solo números y máximo 10 dígitos"); valid = false; }
    else setIdentityCardError("");
    if (!email.trim()) { setEmailError("El correo es obligatorio"); valid = false; }
    else if (!GOB_EMAIL_REGEX.test(email.trim().toLowerCase())) { setEmailError("El correo debe terminar en .gob.ec"); valid = false; }
    else setEmailError("");
    if (!password.trim()) { setPasswordError("La contraseña es obligatoria"); valid = false; }
    else if (password.length > 10) { setPasswordError("Máximo 10 caracteres"); valid = false; }
    else if (!/[A-Z]/.test(password)) { setPasswordError("Debe incluir al menos una mayúscula"); valid = false; }
    else if (!/[^A-Za-z0-9]/.test(password)) { setPasswordError("Debe incluir al menos un carácter especial"); valid = false; }
    else setPasswordError("");
    if (!accountProvider) { setAccountProviderError("Seleccioná una cuenta de acceso"); valid = false; }
    else setAccountProviderError("");
    return valid;
  }

  function generateTemporaryCode() {
    const generated = `${role.toUpperCase().slice(0, 3)}-${Math.floor(1000 + Math.random() * 9000)}`;
    setGeneratedCode(generated);
    setGeneratedCodeExpiresAt(Date.now() + 5 * 60 * 1000);
  }

  function handleResendCode() {
    if (!validateRegistration()) return;
    setResendLoading(true);
    setTimeout(() => {
      const raw = email.split("@")[0].replace(/[._-]/g, " ");
      const name = raw.split(" ").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
      generateTemporaryCode();
      setRegistrationMessage(`Se reenvió el código a ${email.trim()} por ${accountProvider === "google" ? "Google" : "iCloud"}. Bienvenido ${name}.`);
      setResendLoading(false);
    }, 600);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (mode === "registro") {
      if (!validateRegistration()) return;
      setLoading(true);
      setTimeout(() => {
        const raw = email.split("@")[0].replace(/[._-]/g, " ");
        const name = raw.split(" ").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
        generateTemporaryCode();
        setRegistrationMessage(`Registro listo para ${name}. Se envió un código a ${email.trim()} por ${accountProvider === "google" ? "Google" : "iCloud"}.`);
        setLoading(false);
      }, 900);
      return;
    }
    if (!validateLogin()) return;
    setLoading(true);
    setTimeout(() => {
      const raw = email.split("@")[0].replace(/[._-]/g, " ");
      const name = raw.split(" ").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
      onLogin(name);
    }, 1000);
  }

  return (
    <div className="flex min-h-screen h-full bg-white overflow-hidden">
      <AuthLeftPanel onGoHome={onBack} />
      <main className="flex-1 flex flex-col items-center justify-start md:justify-center p-4 sm:p-6 bg-[#F5F7FA] overflow-y-auto" aria-label={`Acceso ${roleLabel}`}>
        <AuthMobileLogo onGoHome={onBack} />
        <div className="w-full max-w-sm py-4 md:py-0">
          <button type="button" onClick={onBack} className="flex items-center gap-1.5 text-[9px] text-[#37474F] hover:text-[#37474F] transition-colors mb-5 border border-[#ECEFF1] rounded-lg px-3 py-2 bg-white hover:bg-[#F5F7FA] font-semibold" style={MONO}>
            <ChevronLeft className="w-3.5 h-3.5" /> VOLVER
          </button>

          {/* Role badge */}
          <div className="flex items-center gap-3 mb-6 p-3 border rounded-xl" style={{ backgroundColor: roleBg, borderColor: `${roleColor}30` }}>
            <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ backgroundColor: `${roleColor}20` }}>
              <RoleIcon className="w-4 h-4" style={{ color: roleColor }} />
            </div>
            <div>
              <p className="text-xs font-bold" style={{ ...COND, color: roleColor }}>{roleLabel}</p>
              <p className="text-[9px]" style={{ ...MONO, color: roleColor + "AA" }}>{roleSub} — Acceso restringido</p>
            </div>
          </div>

          <AccessibilityToolbar accessibilityEnhanced={accessibilityEnhanced} onToggleAccessibility={onToggleAccessibility} hearingImpaired={hearingImpaired} onToggleHearingImpaired={onToggleHearingImpaired} speechEnabled={speechEnabled} onToggleSpeech={onToggleSpeech} />
          {hearingImpaired && (
            <div className="app-a11y-banner mb-4 rounded-lg border border-[#1565C0] bg-[#E3EAF6] p-3">
              <p className="text-[9px] font-semibold text-[#1565C0]" style={MONO}>SUBTÍTULOS VISUALES ACTIVADOS</p>
              <p className="mt-1 text-[9px] text-[#1565C0]" style={MONO}>Los códigos y alertas se mostrarán en texto visible.</p>
            </div>
          )}
          <h1 className="text-2xl font-bold text-[#212121] mb-1" style={COND}>Acceso {roleLabel}</h1>
          <p className="text-xs text-[#424242] mb-6" style={MONO}>Ingresá tus credenciales y el código de acceso institucional</p>

          <div className="flex gap-2 mb-4">
            <button type="button" onClick={() => setMode("login")} className={`flex-1 rounded-lg border px-3 py-2 text-[9px] font-bold tracking-widest transition-all ${mode === "login" ? "border-[#1565C0] bg-[#1565C0] text-white" : "border-[#ECEFF1] bg-white text-[#37474F]"}`} style={MONO}>INGRESAR</button>
            <button type="button" onClick={() => setMode("registro")} className={`flex-1 rounded-lg border px-3 py-2 text-[9px] font-bold tracking-widest transition-all ${mode === "registro" ? "border-[#1565C0] bg-[#1565C0] text-white" : "border-[#ECEFF1] bg-white text-[#37474F]"}`} style={MONO}>REGISTRAR</button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "registro" && (
              <>
                <FormInput label="CÉDULA DE IDENTIDAD" type="text" value={identityCard}
                  onChange={(v) => { setIdentityCard(v.replace(/\D/g, "").slice(0, 10)); setIdentityCardError(""); }}
                  placeholder="1234567890" error={identityCardError}
                  hint="Solo números, máximo 10 dígitos" />
              </>
            )}
            <FormInput label="CORREO ELECTRÓNICO" type="email" value={email}
              onChange={(v) => { setEmail(v); setEmailError(""); }}
              placeholder="usuario@municipio.gob.ec" error={emailError} />
            <FormInput label="CONTRASEÑA" type="password" value={password}
              onChange={(v) => { setPassword(v); setPasswordError(""); }}
              placeholder="••••••••" error={passwordError} />

            {mode === "login" && (
              <div>
                <FormInput label="CÓDIGO DE ACCESO INSTITUCIONAL" type="password" value={code}
                  onChange={(v) => { setCode(v); setCodeError(""); }}
                  placeholder="Código provisto por administración" error={codeError}
                  hint="Solo personal autorizado tiene este código" />
              </div>
            )}

            <PrimaryButton type="submit" icon={Shield} loading={loading}>
              {mode === "registro" ? "REGISTRAR CUENTA" : "INGRESAR AL SISTEMA"}
            </PrimaryButton>
          </form>

          {mode === "registro" && registrationMessage && (
            <div className="mt-3 rounded-lg border border-[#4CAF50]/30 bg-[#E8F5E9] p-3">
              <p className="text-[9px] font-bold text-[#2E7D32]" style={MONO}>REGISTRO COMPLETADO</p>
              <p className="mt-1 text-[9px] text-[#2E7D32]" style={MONO}>{registrationMessage}</p>
              {generatedCode && generatedCodeExpiresAt && (
                <div className="mt-2 rounded border border-[#4CAF50]/30 bg-white/70 p-2">
                  <p className="text-[8px] text-[#2E7D32]" style={MONO}>CÓDIGO TEMPORAL</p>
                  <p className="text-sm font-bold text-[#1565C0]" style={MONO}>{generatedCode}</p>
                  <p className="mt-1 text-[8px] text-[#2E7D32]" style={MONO}>{countdownText}</p>
                </div>
              )}
              <button
                type="button"
                onClick={handleResendCode}
                disabled={resendLoading}
                className="mt-2 w-full rounded-lg border border-[#1565C0] bg-white px-3 py-2 text-[9px] font-bold tracking-widest text-[#1565C0] transition-all hover:bg-[#E3EAF6] disabled:cursor-not-allowed disabled:opacity-70"
                style={MONO}
              >
                {resendLoading ? "REENVIANDO..." : "REENVIAR CÓDIGO"}
              </button>
            </div>
          )}

          {/* Demo hint */}
          <div className="mt-4 p-3 bg-[#FFF8E1] border border-[#FFC107]/40 rounded-lg">
            <p className="text-[8px] text-[#E65100] font-bold mb-0.5" style={MONO}>MODO DEMO — CÓDIGO DE ACCESO</p>
            <p className="text-[9px] text-[#F57C00]" style={MONO}>
              Código para {roleLabel}: <span className="font-bold">{STAFF_CODES[role]}</span>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}

// ─── City Map ─────────────────────────────────────────────────────────────────

function CityMap({ selectedId, onSelect }: { selectedId: string | null; onSelect: (id: string) => void }) {
  const CYCLE = 16, BLOCK = 14;
  const blocks: { x: number; y: number; w: number; h: number; v: number }[] = [];
  for (let r = 0; r * CYCLE < 100; r++) for (let c = 0; c * CYCLE < 100; c++) {
    const bx = c * CYCLE, by = r * CYCLE, w = Math.min(BLOCK, 100 - bx), h = Math.min(BLOCK, 100 - by);
    if (w > 0 && h > 0) blocks.push({ x: bx, y: by, w, h, v: (r * 7 + c * 3) % 4 });
  }

  function blockFill(b: { x: number; y: number; v: number }) {
    if (b.y >= 80) return "#BBDEFB";
    if (b.x >= 64 && b.x < 80 && b.y >= 48 && b.y < 64) return "#C8E6C9";
    return ["#E8ECF0", "#EAEEF2", "#E4E8EE", "#ECF0F4"][b.v];
  }

  return (
    <div className="relative size-full bg-white overflow-hidden select-none">
      <svg viewBox="0 0 100 100" className="size-full" preserveAspectRatio="xMidYMid slice">
        <rect width="100" height="100" fill="#FFFFFF" />
        {blocks.map((b, i) => <rect key={i} x={b.x} y={b.y} width={b.w} height={b.h} fill={blockFill(b)} />)}
        <rect x="65" y="49" width="12" height="12" fill="#A5D6A7" rx="0.3" />
        <rect x="0" y="81" width="100" height="19" fill="#90CAF9" />
        <path d="M0,83 Q8,81 16,83 Q24,85 32,83 Q40,81 48,83 Q56,85 64,83 Q72,81 80,83 Q88,85 96,83" fill="none" stroke="#64B5F6" strokeWidth="0.6" opacity="0.7" />
        {[16,32,48,64,80].map(v => <line key={`h${v}`} x1="0" y1={v} x2="100" y2={v} stroke="#D0D8E4" strokeWidth="0.3" />)}
        {[16,32,48,64,80].map(v => <line key={`v${v}`} x1={v} y1="0" x2={v} y2="80" stroke="#D0D8E4" strokeWidth="0.3" />)}
        {['A','B','C','D','E','F'].map((col, i) => <text key={col} x={i*16+8} y={99} fontSize="2" fill="#607D8B" textAnchor="middle" style={MONO}>{col}</text>)}
        {['1','2','3','4','5'].map((row, i) => <text key={row} x={1} y={i*16+10} fontSize="2" fill="#607D8B" style={MONO}>{row}</text>)}
        <text x="71" y="57" fontSize="1.6" fill="#388E3C" textAnchor="middle" style={MONO}>PARQUE</text>
        <text x="50" y="90" fontSize="1.8" fill="#1565C0" textAnchor="middle" style={MONO}>RÍO URBANO</text>

        {INCIDENTS.map((inc) => {
          const col = sevStyle(inc.severity);
          const isSel = inc.id === selectedId;
          return (
            <g key={inc.id} transform={`translate(${inc.coords.x},${inc.coords.y})`} style={{ cursor: "pointer" }} onClick={() => onSelect(inc.id)}>
              {inc.status === "activo" && (
                <circle r="3" fill="none" stroke={col.dot} strokeWidth="0.5" opacity="0">
                  <animate attributeName="r" values="2.5;7;2.5" dur="2s" repeatCount="indefinite" />
                  <animate attributeName="opacity" values="0.5;0;0.5" dur="2s" repeatCount="indefinite" />
                </circle>
              )}
              {isSel && <circle r="5" fill="none" stroke="#1565C0" strokeWidth="0.8" opacity="0.9" />}
              <circle r="2.8" fill="white" opacity="0.85" />
              <circle r="2.2" fill={col.dot} opacity={inc.status === "resuelto" ? 0.5 : 1} />
              <text x="3.2" y="1" fontSize="1.5" fill="#37474F" style={MONO}>{inc.id.replace("INC-","")}</text>
            </g>
          );
        })}

        <g transform="translate(93.5,7)">
          <circle r="4.5" fill="white" stroke="#CFD8DC" strokeWidth="0.5" />
          <polygon points="0,-3.5 0.8,-1 0,0 -0.8,-1" fill="#1565C0" />
          <polygon points="0,3.5 0.8,1 0,0 -0.8,1" fill="#CFD8DC" />
          <text x="0" y="-4.5" fontSize="1.8" fill="#1565C0" textAnchor="middle" style={MONO} fontWeight="bold">N</text>
        </g>
      </svg>

      <div className="absolute top-2 left-3 flex items-center gap-3 bg-white/80 px-2 py-1 rounded shadow-sm">
        {(["CRÍTICO","MODERADO","BAJO"] as Severity[]).map((s) => {
          const col = sevStyle(s);
          return <div key={s} className="flex items-center gap-1"><div className={`w-2 h-2 rounded-full ${col.bg}`} /><span className="text-[7px] text-[#37474F] hidden sm:block" style={MONO}>{s}</span></div>;
        })}
      </div>
      <div className="absolute top-2 right-2 flex items-center gap-1.5 bg-white/80 px-2 py-0.5 rounded-full border border-red-200">
        <div className="w-1.5 h-1.5 rounded-full bg-[#F44336] animate-pulse" />
        <span className="text-[7px] text-[#F44336]" style={MONO}>EN VIVO</span>
      </div>
      <div className="absolute bottom-3 left-3 flex items-center gap-1.5">
        <div className="relative w-8 h-px bg-[#90A4AE]">
          <div className="absolute left-0 bottom-0 w-px h-1.5 bg-[#90A4AE]" /><div className="absolute right-0 bottom-0 w-px h-1.5 bg-[#90A4AE]" />
        </div>
        <span className="text-[7px] text-[#37474F]" style={MONO}>500m</span>
      </div>
      <div className="absolute bottom-3 right-3 flex flex-col gap-px shadow-sm">
        {["+","−"].map(l => <button key={l} className="w-7 h-7 bg-white border border-[#CFD8DC] text-[#37474F] text-sm flex items-center justify-center hover:bg-[#F5F7FA]" style={MONO} aria-label={l === "+" ? "Acercar mapa" : "Alejar mapa"}>{l}</button>)}
      </div>
    </div>
  );
}

// ─── Header ───────────────────────────────────────────────────────────────────

function Header({ role, userName, onLogout, notifications, onMarkRead, onMarkAllRead, accessibilityEnhanced, onToggleAccessibility, hearingImpaired, onToggleHearingImpaired, speechEnabled, onToggleSpeech }: { role: Role; userName: string; onLogout: () => void; notifications: NotificationItem[]; onMarkRead: (id: string) => void; onMarkAllRead: () => void; accessibilityEnhanced: boolean; onToggleAccessibility: () => void; hearingImpaired: boolean; onToggleHearingImpaired: () => void; speechEnabled: boolean; onToggleSpeech: () => void }) {
  const [timeStr, setTimeStr] = useState("");
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  useEffect(() => {
    const update = () => setTimeStr(new Date().toLocaleTimeString("es-EC", { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
    update(); const t = setInterval(update, 1000); return () => clearInterval(t);
  }, []);

  const criticalActive = INCIDENTS.filter(i => i.severity === "CRÍTICO" && i.status !== "resuelto").length;
  const unreadCount = notifications.filter(n => !n.read).length;
  const stats = [
    { label: "ACTIVOS",    value: INCIDENTS.filter(i => i.status === "activo").length,     dot: "#F44336" },
    { label: "EN PROCESO", value: INCIDENTS.filter(i => i.status === "en_proceso").length, dot: "#FFC107" },
    { label: "RESUELTOS",  value: INCIDENTS.filter(i => i.status === "resuelto").length,   dot: "#4CAF50" },
    { label: "AFECTADOS",  value: INCIDENTS.reduce((a, i) => a + i.affectedCount, 0).toLocaleString("es-EC"), dot: "#2196F3" },
  ];
  const roleLabel: Record<Role, string> = { coordinador: "COORD.", ciudadano: "CIUD.", administrador: "ADMIN." };

  return (
    <header className="flex-none h-14 bg-[#1565C0] flex items-center px-3 md:px-4 gap-2 shrink-0 shadow-md pt-[var(--sat,0px)]">
      <div className="flex items-center gap-2 shrink-0">
        <Shield className="w-5 h-5 text-white shrink-0" />
        <div>
          <div className="text-sm font-bold tracking-[0.16em] text-white leading-none" style={COND}>SIGEC</div>
          <div className="text-[7px] text-blue-200 tracking-widest hidden lg:block" style={MONO}>GESTIÓN DE EMERGENCIAS</div>
        </div>
      </div>
      <div className="h-6 w-px bg-blue-400/40 shrink-0" />

      <div className="hidden sm:flex items-center gap-3 flex-1 overflow-hidden min-w-0">
        {stats.map(s => (
          <div key={s.label} className="flex items-center gap-1 shrink-0">
            <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: s.dot }} />
            <span className="text-sm font-bold text-white leading-none" style={MONO}>{s.value}</span>
            <span className="text-[7px] text-blue-200 tracking-widest hidden lg:block" style={MONO}>{s.label}</span>
          </div>
        ))}
      </div>

      <div className="text-[10px] text-blue-200 shrink-0 hidden md:block" style={MONO}>{timeStr}</div>
      <div className="h-6 w-px bg-blue-400/40 shrink-0 hidden md:block" />

      <div className="hidden lg:flex items-center gap-1.5 shrink-0">
        <button type="button" onClick={onToggleAccessibility} className={`rounded-full border px-2 py-1 text-[8px] font-semibold tracking-widest transition-all ${accessibilityEnhanced ? "border-white/40 bg-white/20 text-white" : "border-blue-300/40 bg-blue-400/20 text-blue-100"}`} style={MONO}>TEXTO</button>
        <button type="button" onClick={onToggleHearingImpaired} className={`rounded-full border px-2 py-1 text-[8px] font-semibold tracking-widest transition-all ${hearingImpaired ? "border-white/40 bg-white/20 text-white" : "border-blue-300/40 bg-blue-400/20 text-blue-100"}`} style={MONO}>SUBTÍTULOS</button>
        <button type="button" onClick={onToggleSpeech} className={`rounded-full border px-2 py-1 text-[8px] font-semibold tracking-widest transition-all ${speechEnabled ? "border-white/40 bg-white/20 text-white" : "border-blue-300/40 bg-blue-400/20 text-blue-100"}`} style={MONO}>AUDIO</button>
      </div>

      {/* Role badge — fixed, no switching */}
      <div className="flex items-center bg-[#0D47A1] px-3 py-1.5 rounded shrink-0 gap-1.5">
        {role === "coordinador" && <Radio className="w-3 h-3 text-blue-200" />}
        {role === "ciudadano" && <Phone className="w-3 h-3 text-blue-200" />}
        {role === "administrador" && <BarChart2 className="w-3 h-3 text-blue-200" />}
        <span className="text-[9px] text-blue-100" style={{ ...COND, fontWeight: 600 }}>{roleLabel[role]}</span>
      </div>

      <div className="relative shrink-0">
        <button type="button" onClick={() => setIsNotificationsOpen((prev) => !prev)} className="relative p-1 rounded-full hover:bg-blue-400/20 transition-colors" aria-label="Notificaciones">
          <Bell className="w-5 h-5 text-blue-200" />
          <AnimatePresence>
            {unreadCount > 0 && (
              <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}
                className="absolute -top-1 -right-1 min-w-4 h-4 px-1 bg-[#F44336] text-white text-[7px] flex items-center justify-center font-bold rounded-full" style={MONO}>
                {unreadCount}
              </motion.span>
            )}
          </AnimatePresence>
        </button>
        {isNotificationsOpen && (
          <div className="absolute right-0 top-10 w-[calc(100vw-2rem)] max-w-80 rounded-xl border border-[#ECEFF1] bg-white shadow-xl z-30">
            <div className="flex items-center justify-between border-b border-[#ECEFF1] px-3 py-2">
              <div>
                <p className="text-[10px] font-bold text-[#1565C0]" style={COND}>NOTIFICACIONES</p>
                <p className="text-[8px] text-[#37474F]" style={MONO}>{role === "ciudadano" ? "Ciudadano" : role === "coordinador" ? "Coordinador" : "Administrador"}</p>
              </div>
              <button type="button" onClick={() => { onMarkAllRead(); setIsNotificationsOpen(false); }} className="text-[8px] text-[#1565C0] font-semibold" style={MONO} aria-label="Marcar todas como leídas">MARCAR TODAS</button>
            </div>
            <div className="max-h-72 overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="px-3 py-4 text-center text-[9px] text-[#37474F]" style={MONO}>Sin notificaciones</div>
              ) : notifications.map((notification) => (
                <button
                  key={notification.id}
                  type="button"
                  onClick={() => { onMarkRead(notification.id); setIsNotificationsOpen(true); }}
                  className={`w-full border-b border-[#F5F7FA] px-3 py-3 text-left transition-colors ${notification.read ? "bg-white" : "bg-[#E3EAF6]"}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold text-[#212121]" style={COND}>{notification.title}</p>
                      <p className="mt-0.5 text-[9px] text-[#37474F] leading-snug" style={MONO}>{notification.message}</p>
                    </div>
                    {!notification.read && <span className="rounded-full bg-[#F44336] px-1.5 py-0.5 text-[7px] text-white" style={MONO}>NUEVO</span>}
                  </div>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-[8px] text-[#37474F]" style={MONO}>{notification.time}</span>
                    <span className="text-[8px] text-[#1565C0]" style={MONO}>{notification.read ? "Leída" : "Marcar"}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <span className="text-[10px] text-blue-200 hidden sm:block truncate max-w-24" style={MONO}>{userName}</span>
        <motion.button whileTap={{ scale: 0.9 }} onClick={onLogout} className="w-8 h-8 flex items-center justify-center rounded hover:bg-blue-400/20 transition-colors" aria-label="Cerrar sesión">
          <LogOut className="w-4 h-4 text-blue-200" />
        </motion.button>
      </div>
    </header>
  );
}

// ─── Incident Row ─────────────────────────────────────────────────────────────

function IncidentRow({ incident, isSelected, onClick }: { incident: Incident; isSelected: boolean; onClick: () => void }) {
  const col = sevStyle(incident.severity);
  const stat = statusCfg(incident.status);
  const Icon = TYPE_ICONS[incident.type];
  return (
    <motion.button whileTap={{ scale: 0.99 }} onClick={onClick}
      className={`w-full text-left px-4 py-4 border-b border-[#ECEFF1] transition-colors hover:bg-[#F5F7FA] active:bg-[#E3EAF6] ${isSelected ? "bg-[#E3EAF6] border-l-[3px] border-l-[#1565C0]" : "border-l-[3px] border-l-transparent"}`}>
      <div className="flex items-start gap-3">
        <div className="mt-1 w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: col.dot }} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-1 mb-1">
            <span className="text-[9px] text-[#37474F]" style={MONO}>{incident.id}</span>
            <span className={`text-[8px] px-1.5 py-0.5 rounded-full ${stat.bgCls}`} style={MONO}>{stat.label}</span>
          </div>
          <p className="text-xs text-[#37474F] font-semibold leading-snug truncate">{incident.title}</p>
          <div className="flex items-center gap-2 mt-1.5">
            <span className="text-[9px] text-[#37474F]" style={MONO}>{incident.reportedAt}hs</span>
            {incident.affectedCount > 0 && <span className="text-[9px] text-[#37474F]" style={MONO}>· {incident.affectedCount.toLocaleString("es-EC")} afect.</span>}
          </div>
        </div>
        <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${col.text}`} />
      </div>
    </motion.button>
  );
}

// ─── Incident Detail ──────────────────────────────────────────────────────────

function IncidentDetail({ incident }: { incident: Incident }) {
  const col = sevStyle(incident.severity);
  const stat = statusCfg(incident.status);
  const Icon = TYPE_ICONS[incident.type];
  return (
    <div className="size-full flex flex-col overflow-hidden bg-white">
      <div className="h-1 shrink-0" style={{ backgroundColor: col.dot }} />
      <div className="shrink-0 p-4 border-b border-[#ECEFF1]">
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex items-center gap-2"><Icon className={`w-4 h-4 ${col.text}`} /><span className="text-[9px] text-[#37474F]" style={MONO}>{incident.id}</span></div>
          <div className="flex gap-1.5 flex-wrap justify-end">
            <span className={`text-[8px] px-2 py-0.5 rounded-full border ${col.badgeCls}`} style={MONO}>{col.label}</span>
            <span className={`text-[8px] px-2 py-0.5 rounded-full ${stat.bgCls}`} style={MONO}>{stat.label}</span>
          </div>
        </div>
        <h2 className="text-base font-bold text-[#212121] leading-tight mb-2" style={{ ...COND, letterSpacing: "0.03em" }}>{incident.title}</h2>
        <p className="text-[11px] text-[#424242] leading-relaxed">{incident.description}</p>
      </div>
      <div className="shrink-0 p-3 border-b border-[#ECEFF1] bg-[#F5F7FA] grid grid-cols-2 gap-3">
        {[
          { label: "UBICACIÓN", value: incident.location, Icon: MapPin },
          { label: "REPORTADO POR", value: `${incident.reportedBy} · ${incident.reportedAt}hs`, Icon: Clock },
          { label: "AFECTADOS", value: incident.affectedCount > 0 ? `${incident.affectedCount.toLocaleString("es-EC")} personas` : "Sin afectados", Icon: Users },
          { label: "UNIDAD", value: incident.assignedUnit || "Sin asignar", Icon: Radio },
        ].map(item => (
          <div key={item.label}>
            <div className="flex items-center gap-1 mb-0.5"><item.Icon className="w-2.5 h-2.5 text-[#37474F]" /><span className="text-[7px] text-[#37474F] tracking-widest" style={MONO}>{item.label}</span></div>
            <p className="text-[10px] text-[#37474F] leading-snug">{item.value}</p>
          </div>
        ))}
      </div>
      <div className="shrink-0 px-4 pt-3 pb-1 flex items-center gap-2">
        <div className="h-px flex-1 bg-[#ECEFF1]" />
        <span className="text-[8px] text-[#37474F] tracking-widest shrink-0" style={MONO}>HISTORIAL</span>
        <div className="h-px flex-1 bg-[#ECEFF1]" />
      </div>
      <div className="flex-1 overflow-y-auto px-4 pb-4 space-y-3">
        {[...incident.timeline].reverse().map((entry, i, arr) => (
          <div key={i} className="flex gap-3 items-start">
            <div className="flex flex-col items-center shrink-0">
              <div className="w-2 h-2 rounded-full mt-0.5" style={{ backgroundColor: i === 0 ? "#1565C0" : "#CFD8DC" }} />
              {i < arr.length - 1 && <div className="w-px bg-[#ECEFF1] mt-1" style={{ height: 24 }} />}
            </div>
            <div className="flex-1 pb-1">
              <div className="flex items-center gap-2 mb-0.5">
                <span className="text-[9px] text-[#1565C0] font-medium" style={MONO}>{entry.time}hs</span>
                <span className="text-[9px] text-[#37474F]">→ {entry.actor}</span>
              </div>
              <p className="text-[10px] text-[#37474F] leading-snug">{entry.action}</p>
            </div>
          </div>
        ))}
      </div>
      <div className="shrink-0 p-3 border-t border-[#ECEFF1] grid grid-cols-2 gap-2">
        <PrimaryButton fullWidth={false} icon={Radio}>ASIGNAR UNIDAD</PrimaryButton>
        <PrimaryButton fullWidth={false} variant="secondary">ESCALAR</PrimaryButton>
      </div>
    </div>
  );
}

// ─── Panel Nav Buttons ─────────────────────────────────────────────────────────

/**
 * PanelNav — Barra de navegación superior con botones "ATRÁS" e "INICIO".
 *
 * Recibe callbacks `onBack` y `onHome` desde el componente padre para
 * integrarse con la navegación por estado (setState) de la aplicación.
 * - `onBack`: retrocede un paso dentro de la vista actual, o vuelve a la
 *   selección de roles / landing si ya está en el paso inicial.
 * - `onHome`: siempre redirige a la pantalla principal (landing page).
 */
function PanelNav({ onBack, onHome }: { onBack?: () => void; onHome?: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const btnCls = "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#ECEFF1] text-[#212121] text-[10px] tracking-wider hover:bg-[#F5F7FA] hover:border-[#CFD8DC] transition-all duration-200 shadow-sm cursor-pointer select-none";

  function scrollToTop() {
    let el = ref.current?.parentElement;
    while (el) {
      const s = getComputedStyle(el);
      if ((s.overflowY === "auto" || s.overflowY === "scroll") && el.scrollHeight > el.clientHeight) {
        el.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      el = el.parentElement;
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div ref={ref} className="flex items-center gap-2 px-4 pt-3 pb-2 shrink-0">
      <button onClick={() => (onBack ? onBack() : window.history.back())} className={btnCls} style={MONO} aria-label="Volver atrás">
        <ChevronLeft className="w-3 h-3" />
        <span>ATRÁS</span>
      </button>
      <button onClick={() => (onHome ? onHome() : scrollToTop())} className={btnCls} style={MONO} aria-label="Volver al inicio">
        <Home className="w-3 h-3" />
        <span>INICIO</span>
      </button>
    </div>
  );
}

// ─── Coordinator View ─────────────────────────────────────────────────────────

/**
 * CoordinatorView — Panel principal del coordinador con mapa, lista y detalle.
 *
 * Recibe `onBack` y `onHome` para integrarse con la navegación de AppContent.
 * La lógica de "ATRÁS" es contextual: si el usuario está en la pestaña detalle,
 * retrocede a la pestaña lista; si está en mapa, retrocede a lista; y si ya
 * está en lista, ejecuta `onBack` para volver a la selección de roles.
 */
function CoordinatorView({
  selectedId, setSelectedId,
  onBack, onHome,
}: {
  selectedId: string | null;
  setSelectedId: (id: string) => void;
  onBack?: () => void;
  onHome?: () => void;
}) {
  const [filter, setFilter] = useState<FilterLevel>("TODOS");
  const [search, setSearch] = useState("");
  const [mobileTab, setMobileTab] = useState<MobileTab>("lista");

  // Callback contextual para "ATRÁS": primero retrocede entre pestañas móviles,
  // y solo si ya está en "lista" ejecuta el onBack global (volver a roles/landing).
  function handlePanelBack() {
    if (mobileTab === "detalle" || mobileTab === "mapa") {
      setMobileTab("lista");
    } else {
      onBack?.();
    }
  }
  const isMobile = useIsMobile();
  const searchId = useId();

  const filtered = INCIDENTS.filter(inc => {
    if (filter !== "TODOS" && inc.severity !== filter) return false;
    if (search && !inc.title.toLowerCase().includes(search.toLowerCase()) && !inc.location.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });
  const selected = INCIDENTS.find(i => i.id === selectedId) ?? null;

  function handleSelect(id: string) { setSelectedId(id); if (isMobile) setMobileTab("detalle"); }

  const filterTabs: { label: string; value: FilterLevel; activeCls: string }[] = [
    { label: "TODOS",   value: "TODOS",    activeCls: "border-b-2 border-[#2196F3] text-[#1565C0]" },
    { label: "CRÍTICO", value: "CRÍTICO",  activeCls: "border-b-2 border-[#F44336] text-[#F44336]" },
    { label: "MODER.",  value: "MODERADO", activeCls: "border-b-2 border-[#FFC107] text-[#E65100]" },
    { label: "BAJO",    value: "BAJO",     activeCls: "border-b-2 border-[#4CAF50] text-[#2E7D32]" },
  ];

  const Sidebar = (
    <div className="flex flex-col min-h-0 h-full bg-white">
      <div className="shrink-0 p-2 border-b border-[#ECEFF1]">
        <div className="flex items-center gap-2 bg-[#F5F7FA] border border-[#ECEFF1] px-2.5 py-2 rounded-lg">
          <Search className="w-3.5 h-3.5 text-[#37474F] shrink-0" />
          <label htmlFor={searchId} className="sr-only">Buscar incidente</label>
          <input id={searchId} value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar incidente..." className="flex-1 bg-transparent text-xs text-[#37474F] placeholder:text-[#37474F] outline-none" style={MONO} />
        </div>
      </div>
      <div className="shrink-0 flex border-b border-[#ECEFF1]">
        {filterTabs.map(tab => (
          <button key={tab.value} onClick={() => setFilter(tab.value)} className={`flex-1 py-2 text-[7px] tracking-wider transition-colors ${filter === tab.value ? tab.activeCls : "text-[#37474F] hover:text-[#37474F]"}`} style={MONO}>
            {tab.label}
          </button>
        ))}
      </div>
      <div className="flex-1 overflow-y-auto">
        {filtered.length === 0
          ? <div className="p-6 text-center"><p className="text-[10px] text-[#37474F]" style={MONO}>Sin resultados</p></div>
          : filtered.map(inc => <IncidentRow key={inc.id} incident={inc} isSelected={inc.id === selectedId} onClick={() => handleSelect(inc.id)} />)
        }
      </div>
      <div className="shrink-0 px-4 py-2 border-t border-[#ECEFF1] bg-[#F5F7FA]">
        <span className="text-[8px] text-[#37474F]" style={MONO}>{filtered.length} INCIDENTE{filtered.length !== 1 ? "S" : ""}</span>
      </div>
    </div>
  );

  if (isMobile) {
    const mobileTabs: { value: MobileTab; label: string; Icon: React.ElementType }[] = [
      { value: "lista",   label: "LISTA",   Icon: List },
      { value: "mapa",    label: "MAPA",    Icon: MapPin },
      { value: "detalle", label: "DETALLE", Icon: Eye },
    ];
    return (
      <div className="flex-1 flex flex-col min-h-0">
        <PanelNav onBack={handlePanelBack} onHome={onHome} />
        <div className="flex-1 overflow-hidden min-h-0 relative">
          <AnimatePresence mode="wait">
            <motion.div key={mobileTab} className="size-full absolute inset-0"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}>
              {mobileTab === "lista"   && <div className="size-full overflow-y-auto">{Sidebar}</div>}
              {mobileTab === "mapa"    && <CityMap selectedId={selectedId} onSelect={handleSelect} />}
              {mobileTab === "detalle" && (
                selected
                  ? <div className="size-full overflow-y-auto"><IncidentDetail incident={selected} /></div>
                  : <div className="size-full flex flex-col items-center justify-center gap-3 bg-[#F5F7FA]">
                      <Eye className="w-8 h-8 text-[#37474F]" />
                      <p className="text-[11px] text-[#37474F] text-center" style={MONO}>Seleccioná un incidente<br />desde la lista o el mapa</p>
                    </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Bottom tab bar */}
        <nav className="shrink-0 h-16 bg-white border-t border-[#ECEFF1] flex shadow-[0_-2px_12px_rgba(0,0,0,0.06)] pb-[var(--sab,0px)]" aria-label="Navegación móvil">
          {mobileTabs.map(tab => {
            const isActive = mobileTab === tab.value;
            return (
              <motion.button key={tab.value} onClick={() => setMobileTab(tab.value)} whileTap={{ scale: 0.92 }}
                className={`flex-1 flex flex-col items-center justify-center gap-1 transition-colors ${isActive ? "text-[#1565C0]" : "text-[#37474F]"}`}>
                <tab.Icon className={`w-5 h-5 ${isActive ? "text-[#1565C0]" : "text-[#37474F]"}`} />
                <span className="text-[8px]" style={{ ...MONO, fontWeight: isActive ? 600 : 400 }}>{tab.label}</span>
                {isActive && <motion.div layoutId="tabIndicator" className="h-0.5 w-6 bg-[#1565C0] rounded-full" style={{ marginTop: -2 }} />}
              </motion.button>
            );
          })}
        </nav>
    </div>
  );
}

  return (
    <div className="flex-1 flex flex-col overflow-hidden min-h-0">
      <PanelNav onBack={handlePanelBack} onHome={onHome} />
      <div className="flex-1 flex overflow-hidden min-h-0">
        <aside className="w-56 lg:w-64 shrink-0 flex flex-col border-r border-[#ECEFF1] min-h-0" aria-label="Lista de incidentes">{Sidebar}</aside>
      <main className="flex-1 flex flex-col min-w-0" aria-label="Mapa operativo">
        <div className="shrink-0 flex items-center gap-2 px-4 py-2 bg-white border-b border-[#ECEFF1]">
          <div className="w-2 h-2 rounded-full bg-[#F44336] animate-pulse" />
          <span className="text-[9px] text-[#37474F] tracking-widest" style={MONO}>MAPA OPERATIVO EN TIEMPO REAL</span>
        </div>
        <div className="flex-1 relative"><CityMap selectedId={selectedId} onSelect={setSelectedId} /></div>
      </main>
      <aside className="w-64 lg:w-72 shrink-0 flex flex-col border-l border-[#ECEFF1] min-h-0" aria-label="Detalle del incidente">
        {selected
          ? <IncidentDetail incident={selected} />
          : <div className="size-full flex flex-col items-center justify-center gap-3 bg-[#F5F7FA]">
              <Eye className="w-8 h-8 text-[#37474F]" />
              <p className="text-[10px] text-[#37474F] text-center leading-relaxed" style={MONO}>Seleccioná un incidente<br />del mapa o la lista</p>
            </div>
        }
      </aside>
      </div>
    </div>
  );
}

// ─── Citizen View ─────────────────────────────────────────────────────────────

// Auto-send overlay for serious incident types
function GraveOverlay({ incidentType, onDone }: { incidentType: IncidentType; onDone: (id: string) => void }) {
  const [phase, setPhase] = useState<"locating" | "sending" | "done">("locating");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const Icon = TYPE_ICONS[incidentType];

  useEffect(() => {
    const fallback = { lat: -0.1807, lng: -78.4678 };
    if (!navigator.geolocation) { setCoords(fallback); setPhase("sending"); return; }
    navigator.geolocation.getCurrentPosition(
      (pos) => { setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude }); setPhase("sending"); },
      () => { setCoords(fallback); setPhase("sending"); },
      { timeout: 5000 }
    );
  }, []);

  useEffect(() => {
    if (phase === "sending") { const t = setTimeout(() => setPhase("done"), 1400); return () => clearTimeout(t); }
    if (phase === "done") {
      const newId = `INC-${Math.floor(Math.random() * 900 + 2848)}`;
      const t = setTimeout(() => onDone(newId), 1800);
      return () => clearTimeout(t);
    }
  }, [phase, onDone]);

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#B71C1C]"
    >
      {[1, 2, 3].map((i) => (
        <motion.div key={i} className="absolute rounded-full border-2 border-white/25"
          initial={{ width: 100, height: 100, opacity: 0.5 }}
          animate={{ width: 100 + i * 100, height: 100 + i * 100, opacity: 0 }}
          transition={{ duration: 2.2, repeat: Infinity, delay: i * 0.55, ease: "easeOut" }}
        />
      ))}

      <motion.div className="w-28 h-28 rounded-full bg-white/15 flex items-center justify-center mb-8 relative z-10"
        animate={phase === "done" ? { scale: [1, 1.2, 1] } : {}}
        transition={{ duration: 0.45 }}
      >
        {phase === "done"
          ? <CheckCircle className="w-14 h-14 text-white" />
          : <Icon className="w-14 h-14 text-white" />
        }
      </motion.div>

      <div className="text-center relative z-10 px-10">
        <p className="text-3xl font-bold text-white tracking-widest mb-1.5" style={COND}>
          {phase === "locating" ? "OBTENIENDO UBICACIÓN" : phase === "sending" ? "ENVIANDO ALERTA" : "¡ALERTA ENVIADA!"}
        </p>
        <p className="text-sm text-red-200 mb-5 leading-snug" style={MONO}>
          {phase === "locating" && "Detectando tu posición GPS automáticamente"}
          {phase === "sending" && coords && `GPS: ${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`}
          {phase === "done" && "Coordinadores alertados · Ayuda en camino"}
        </p>
        {phase !== "done" ? (
          <div className="flex items-center justify-center gap-2">
            {[0, 1, 2].map((i) => (
              <motion.div key={i} className="w-2 h-2 rounded-full bg-white/60"
                animate={{ opacity: [0.3, 1, 0.3] }}
                transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.2 }}
              />
            ))}
          </div>
        ) : (
          <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
            className="inline-flex items-center gap-2 px-4 py-2 bg-white/15 rounded-full">
            <div className="w-2 h-2 rounded-full bg-white animate-pulse" />
            <span className="text-[10px] text-white font-semibold tracking-widest" style={MONO}>SEVERIDAD CRÍTICA · EN ATENCIÓN</span>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}

// Voice recording hook — wraps Web Speech API
type VoiceRecognitionInstance = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

declare global {
  interface Window {
    webkitSpeechRecognition?: new () => VoiceRecognitionInstance;
    SpeechRecognition?: new () => VoiceRecognitionInstance;
  }
}

function useVoiceRecognition(onResult: (text: string) => void) {
  const [listening, setListening] = useState(false);
  const [supported, setSupported] = useState(false);
  const recogRef = useRef<VoiceRecognitionInstance | null>(null);

  useEffect(() => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRec) {
      setSupported(true);
      const rec = new SpeechRec();
      rec.lang = "es-EC";
      rec.continuous = false;
      rec.interimResults = false;
      rec.onresult = (e) => {
        const text = e.results[0][0].transcript;
        onResult(text);
        setListening(false);
      };
      rec.onerror = () => setListening(false);
      rec.onend = () => setListening(false);
      recogRef.current = rec;
    }
  }, [onResult]);

  function toggle() {
    if (!recogRef.current) return;
    if (listening) { recogRef.current.stop(); setListening(false); }
    else { recogRef.current.start(); setListening(true); }
  }

  return { listening, supported, toggle };
}

/**
 * CitizenView — Flujo de reporte ciudadano de incidentes.
 *
 * Recibe `onBack` y `onHome` para integrarse con la navegación de AppContent.
 * La lógica de "ATRÁS" es contextual y retrocede paso a paso:
 *   1. Si el overlay de emergencia grave está abierto → lo cierra
 *   2. Si hay un tipo seleccionado (formulario visible) → deselecciona el tipo
 *   3. Si ya está en la pantalla inicial → ejecuta `onBack` (volver a roles/landing)
 */
function CitizenView({ onBack, onHome }: { onBack?: () => void; onHome?: () => void }) {
  const [selectedType, setSelectedType] = useState<IncidentType | null>(null);
  const [form, setForm] = useState<{ description: string; location: string; severity: Severity | "" }>({ description: "", location: "", severity: "" });
  const [submitted, setSubmitted] = useState<string | null>(null);
  const [graveOverlay, setGraveOverlay] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const descriptionId = useId();
  const locationInputId = useId();
  const severityId = useId();
  const photoId = useId();

  const { listening, supported: voiceSupported, toggle: toggleVoice } = useVoiceRecognition((text) => {
    setForm(f => ({ ...f, description: f.description ? `${f.description} ${text}` : text }));
  });

  // Callback contextual para "ATRÁS": retrocede un paso en el flujo ciudadano.
  function handlePanelBack() {
    if (graveOverlay) {
      setGraveOverlay(false);
    } else if (selectedType !== null) {
      setSelectedType(null);
      setForm({ description: "", location: "", severity: "" });
    } else {
      onBack?.();
    }
  }

  function handleSelectType(type: IncidentType) {
    setSelectedType(type);
    if (GRAVE_TYPES.has(type)) {
      setGraveOverlay(true);
    } else {
      setForm({ description: "", location: "", severity: "" });
    }
  }

  function handleSubmitForm() {
    const newId = `INC-${Math.floor(Math.random() * 900 + 2848)}`;
    setSubmitted(newId);
    setTimeout(() => setSubmitted(null), 5000);
    setForm({ description: "", location: "", severity: "" });
    setSelectedType(null);
  }

  function handleGPS() {
    setGpsLoading(true);
    if (!navigator.geolocation) {
      setForm(f => ({ ...f, location: "Av. Amazonas N36-22, Quito" }));
      setGpsLoading(false);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm(f => ({ ...f, location: `${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)}` }));
        setGpsLoading(false);
      },
      () => {
        setForm(f => ({ ...f, location: "Av. Amazonas N36-22, Quito" }));
        setGpsLoading(false);
      },
      { timeout: 6000 }
    );
  }

  // Two groups: grave (auto-GPS) and leve (form)
  const graveTypes: { value: IncidentType; label: string }[] = [
    { value: "accidente", label: "Accidente" },
    { value: "incendio",  label: "Incendio" },
    { value: "robo",      label: "Robo" },
  ];
  const leveTypes: { value: IncidentType; label: string }[] = [
    { value: "inundación", label: "Inundación" },
    { value: "corte_luz",  label: "Corte de luz" },
    { value: "disturbio",  label: "Disturbio" },
  ];

  const showForm = selectedType !== null && !GRAVE_TYPES.has(selectedType);

  return (
    <main className="flex-1 overflow-y-auto bg-[#F5F7FA] min-h-0 relative" aria-label="Reporte ciudadano">
      <PanelNav onBack={handlePanelBack} onHome={onHome} />
      <AnimatePresence>
        {graveOverlay && selectedType && (
          <GraveOverlay
            incidentType={selectedType}
            onDone={(id) => {
              setGraveOverlay(false);
              setSelectedType(null);
              setSubmitted(id);
              setTimeout(() => setSubmitted(null), 5000);
            }}
          />
        )}
      </AnimatePresence>

      <div className="max-w-lg mx-auto px-4 pb-6">
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-2">
            <Phone className="w-4 h-4 text-[#1565C0]" />
            <span className="text-[9px] text-[#1565C0] tracking-widest" style={MONO}>REPORTE CIUDADANO</span>
          </div>
          <h1 className="text-2xl font-bold text-[#212121] leading-none mb-1.5" style={{ ...COND, letterSpacing: "0.05em" }}>REPORTAR INCIDENTE</h1>
          <p className="text-xs text-[#424242]" style={MONO}>Seleccioná el tipo de incidente para continuar.</p>
        </div>

        <AnimatePresence>
          {submitted && (
            <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
              className="mb-5 p-3 bg-[#E8F5E9] border border-[#4CAF50]/40 rounded-xl flex items-center gap-3">
              <CheckCircle className="w-4 h-4 text-[#4CAF50] shrink-0" />
              <div>
                <p className="text-[11px] text-[#2E7D32] font-medium">Reporte enviado exitosamente</p>
                <p className="text-[9px] text-[#4CAF50]" style={MONO}>ID asignado: {submitted}</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Grave incident types ── */}
        <div className="mb-4">
          <div className="flex items-center gap-2 mb-2.5">
            <div className="w-2 h-2 rounded-full bg-[#F44336] animate-pulse shrink-0" />
            <span className="text-[8px] text-[#F44336] tracking-widest font-semibold" style={MONO}>EMERGENCIA GRAVE — ENVÍO AUTOMÁTICO CON GPS</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {graveTypes.map(({ value, label }) => {
              const Icon = TYPE_ICONS[value];
              const isSel = selectedType === value;
              return (
                <motion.button
                  key={value}
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={() => handleSelectType(value)}
                  className={`relative p-3 border-2 rounded-xl flex flex-col items-center gap-1.5 transition-all duration-150 overflow-hidden ${
                    isSel
                      ? "border-[#F44336] bg-[#FFEBEE]"
                      : "border-[#FFCDD2] bg-white hover:border-[#F44336] hover:bg-[#FFEBEE]"
                  }`}
                >
                  <motion.div
                    className="absolute inset-0 bg-[#F44336]/5 rounded-xl"
                    animate={{ opacity: [0, 1, 0] }}
                    transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
                  />
                  <Icon className="w-5 h-5 text-[#F44336] relative z-10" />
                  <span className="text-[9px] text-[#F44336] font-semibold text-center leading-tight relative z-10" style={MONO}>{label}</span>
                  <span className="text-[7px] text-[#EF9A9A] text-center leading-tight relative z-10" style={MONO}>Auto GPS</span>
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* ── Leve incident types ── */}
        <div className="mb-5">
          <div className="flex items-center gap-2 mb-2.5">
            <div className="w-2 h-2 rounded-full bg-[#FFC107] shrink-0" />
            <span className="text-[8px] text-[#E65100] tracking-widest font-semibold" style={MONO}>INCIDENTE NO GRAVE — REQUIERE FORMULARIO</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {leveTypes.map(({ value, label }) => {
              const Icon = TYPE_ICONS[value];
              const isSel = selectedType === value;
              return (
                <motion.button
                  key={value}
                  type="button"
                  whileTap={{ scale: 0.95 }}
                  onClick={() => handleSelectType(value)}
                  className={`p-3 border rounded-xl flex flex-col items-center gap-1.5 transition-colors duration-150 ${
                    isSel
                      ? "border-[#1565C0] bg-[#E3EAF6]"
                      : "border-[#ECEFF1] bg-white hover:border-[#90A4AE]"
                  }`}
                >
                  <Icon className={`w-5 h-5 ${isSel ? "text-[#1565C0]" : "text-[#37474F]"}`} />
                  <span className={`text-[9px] text-center leading-tight ${isSel ? "text-[#1565C0]" : "text-[#37474F]"}`} style={MONO}>{label}</span>
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* ── Form — only for leve types ── */}
        <AnimatePresence>
          {showForm && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
            >
              <div className="bg-white rounded-xl border border-[#ECEFF1] p-4 md:p-5 shadow-sm space-y-5">
                {/* Indicator of selected type */}
                <div className="flex items-center gap-2 pb-3 border-b border-[#F5F7FA]">
                  {(() => { const Icon = TYPE_ICONS[selectedType!]; return <Icon className="w-4 h-4 text-[#1565C0]" />; })()}
                  <span className="text-xs font-semibold text-[#1565C0]" style={COND}>
                    {leveTypes.find(t => t.value === selectedType)?.label}
                  </span>
                  <button type="button" onClick={() => setSelectedType(null)}
                    className="ml-auto text-[8px] text-[#37474F] hover:text-[#37474F]" style={MONO}>
                    CAMBIAR
                  </button>
                </div>

                {/* Description with voice */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor={descriptionId} className="block text-[8px] text-[#37474F] tracking-widest" style={MONO}>DESCRIPCIÓN</label>
                    {voiceSupported && (
                      <motion.button type="button" whileTap={{ scale: 0.92 }} onClick={toggleVoice}
                        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[8px] font-semibold transition-all duration-150 ${
                          listening
                            ? "bg-[#F44336] text-white shadow-[0_0_0_3px_rgba(244,67,54,0.20)]"
                            : "bg-[#F5F7FA] border border-[#ECEFF1] text-[#37474F] hover:border-[#1565C0] hover:text-[#1565C0]"
                        }`} style={MONO}>
                        {listening ? (
                          <>
                            <motion.div className="w-2 h-2 rounded-full bg-white"
                              animate={{ scale: [1, 1.4, 1] }} transition={{ duration: 0.6, repeat: Infinity }} />
                            ESCUCHANDO...
                          </>
                        ) : (
                          <>
                            <svg className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor">
                              <path d="M12 1a4 4 0 0 1 4 4v7a4 4 0 0 1-8 0V5a4 4 0 0 1 4-4zm6.364 9.636a1 1 0 0 1 1.32 1.497A8.966 8.966 0 0 1 13 20.945V23h-2v-2.055A8.966 8.966 0 0 1 4.316 12.13a1 1 0 0 1 1.32-1.497A6.97 6.97 0 0 0 5 12a7 7 0 0 0 14 0 6.97 6.97 0 0 0-.636-2.364z"/>
                            </svg>
                            VOZ
                          </>
                        )}
                      </motion.button>
                    )}
                  </div>
                  <div className={`flex items-start bg-white border rounded-lg px-3 py-3 transition-all duration-150 ${
                    listening ? "border-[#F44336] shadow-[0_0_0_3px_rgba(244,67,54,0.10)]" : "border-[#ECEFF1]"
                  }`}>
                    <textarea id={descriptionId} value={form.description} onChange={(e) => setForm(f => ({ ...f, description: e.target.value }))}
                      placeholder={listening ? "Estoy escuchando..." : "Describí lo que está ocurriendo..."}
                      rows={3} className="flex-1 bg-transparent text-xs text-[#212121] placeholder:text-[#37474F] outline-none resize-none leading-relaxed" style={MONO} />
                  </div>
                  {listening && (
                    <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-1 text-[9px] text-[#F44336]" style={MONO}>
                      Hablá ahora — el texto se agregará automáticamente
                    </motion.p>
                  )}
                </div>

                {/* Location */}
                <div>
                  <label htmlFor={locationInputId} className="block text-[8px] text-[#37474F] tracking-widest mb-2" style={MONO}>UBICACIÓN</label>
                  <div className="flex gap-2">
                    <div className="flex-1 flex items-center gap-2 bg-[#F5F7FA] border border-[#ECEFF1] rounded-lg px-3 focus-within:border-[#1565C0] focus-within:shadow-[0_0_0_3px_rgba(21,101,192,0.10)] transition-all duration-150">
                      <MapPin className="w-3.5 h-3.5 text-[#37474F] shrink-0" />
                      <input id={locationInputId} value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))}
                        placeholder="Calle, altura o referencia..." className="flex-1 bg-transparent py-3 text-xs text-[#37474F] placeholder:text-[#37474F] outline-none" style={MONO} />
                    </div>
                    <motion.button whileTap={{ scale: 0.95 }} type="button" onClick={handleGPS} disabled={gpsLoading}
                      className={`px-3 border rounded-lg text-[9px] transition-colors shrink-0 flex items-center gap-1.5 ${
                        gpsLoading ? "bg-[#E3EAF6] border-[#1565C0] text-[#1565C0]" : "bg-[#F5F7FA] border-[#ECEFF1] text-[#37474F] hover:border-[#90A4AE]"
                      }`} style={MONO}>
                      {gpsLoading
                        ? <svg className="animate-spin w-3 h-3" viewBox="0 0 24 24" fill="none"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>
                        : <MapPin className="w-3 h-3" />
                      }
                      GPS
                    </motion.button>
                  </div>
                </div>

                {/* Severity */}
                <div>
                  <p id={severityId} className="block text-[8px] text-[#37474F] tracking-widest mb-2" style={MONO}>GRAVEDAD ESTIMADA</p>
                  <div className="flex gap-2" role="radiogroup" aria-labelledby={severityId}>
                    {([
                      { value: "CRÍTICO" as Severity,  label: "Crítico",  active: "border-[#F44336] bg-[#FFEBEE] text-[#F44336]" },
                      { value: "MODERADO" as Severity, label: "Moderado", active: "border-[#FFC107] bg-[#FFF8E1] text-[#E65100]" },
                      { value: "BAJO" as Severity,     label: "Bajo",     active: "border-[#4CAF50] bg-[#E8F5E9] text-[#2E7D32]" },
                    ]).map(({ value, label, active }) => (
                      <motion.button key={value} whileTap={{ scale: 0.96 }} type="button"
                        onClick={() => setForm(f => ({ ...f, severity: value }))}
                        className={`flex-1 py-3 border text-[9px] tracking-widest transition-colors duration-150 rounded-lg ${form.severity === value ? active : "border-[#ECEFF1] bg-[#F5F7FA] text-[#37474F] hover:border-[#CFD8DC]"}`} style={MONO}>
                        {label.toUpperCase()}
                      </motion.button>
                    ))}
                  </div>
                </div>

                {/* Photo */}
                <div>
                  <p id={photoId} className="block text-[8px] text-[#37474F] tracking-widest mb-2" style={MONO}>FOTOGRAFÍA <span className="text-[#37474F]">— OPCIONAL</span></p>
                  <motion.div whileTap={{ scale: 0.99 }} role="button" tabIndex={0} aria-labelledby={photoId} className="border border-dashed border-[#CFD8DC] rounded-xl p-5 flex items-center justify-center gap-3 hover:border-[#90A4AE] hover:bg-[#F5F7FA] transition-colors cursor-pointer">
                    <Camera className="w-5 h-5 text-[#37474F]" />
                    <span className="text-[10px] text-[#37474F]" style={MONO}>Adjuntar imagen del incidente</span>
                  </motion.div>
                </div>

                <PrimaryButton onClick={handleSubmitForm} disabled={!form.description || !form.location} icon={Send}>
                  ENVIAR REPORTE
                </PrimaryButton>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Recent reports */}
        <div className="mt-7">
          <div className="flex items-center gap-2 mb-3">
            <Clock className="w-3 h-3 text-[#37474F]" />
            <span className="text-[8px] text-[#37474F] tracking-widest" style={MONO}>MIS REPORTES RECIENTES</span>
          </div>
          {INCIDENTS.slice(0, 3).map(inc => {
            const col = sevStyle(inc.severity); const stat = statusCfg(inc.status); const Icon = TYPE_ICONS[inc.type];
            return (
              <div key={inc.id} className="flex items-center gap-3 p-3.5 bg-white rounded-xl border border-[#ECEFF1] mb-2 shadow-sm">
                <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: col.dot }} />
                <Icon className={`w-3.5 h-3.5 shrink-0 ${col.text}`} />
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-[#37474F] font-medium truncate">{inc.title}</p>
                  <span className="text-[8px] text-[#37474F]" style={MONO}>{inc.id} · {inc.reportedAt}hs</span>
                </div>
                <span className={`text-[8px] px-2 py-0.5 rounded-full shrink-0 ${stat.bgCls}`} style={MONO}>{stat.label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </main>
  );
}

// ─── Admin View ───────────────────────────────────────────────────────────────

/**
 * AdminView — Panel de administración con resumen operativo y estadísticas.
 *
 * Recibe `onBack` y `onHome` para integrarse con la navegación de AppContent.
 * No tiene sub-navegación interna, por lo que "ATRÁS" siempre vuelve a la
 * selección de roles / landing.
 */
function AdminView({ onBack, onHome }: { onBack?: () => void; onHome?: () => void }) {
  const totalAffected = INCIDENTS.reduce((a, i) => a + i.affectedCount, 0);
  const cards = [
    { label: "ACTIVOS",    value: INCIDENTS.filter(i => i.status === "activo").length,     sub: "requieren atención", color: "#F44336" },
    { label: "CRÍTICOS",   value: INCIDENTS.filter(i => i.severity === "CRÍTICO").length,  sub: "prioridad máxima",   color: "#F44336" },
    { label: "EN PROCESO", value: INCIDENTS.filter(i => i.status === "en_proceso").length, sub: "unidad asignada",    color: "#FFC107" },
    { label: "RESUELTOS",  value: INCIDENTS.filter(i => i.status === "resuelto").length,   sub: "últimas 24h",        color: "#4CAF50" },
  ];
  const typeBreakdown: Record<IncidentType, number> = { inundación: 0, accidente: 0, corte_luz: 0, incendio: 0, disturbio: 0, robo: 0 };
  INCIDENTS.forEach(i => { typeBreakdown[i.type]++; });

  return (
    <main className="flex-1 overflow-y-auto bg-[#F5F7FA] min-h-0" aria-label="Panel de administración">
      <PanelNav onBack={onBack} onHome={onHome} />
      <div className="max-w-5xl mx-auto px-4 md:px-6 pb-6">
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-2"><BarChart2 className="w-4 h-4 text-[#1565C0]" /><span className="text-[9px] text-[#1565C0] tracking-widest" style={MONO}>PANEL DE ADMINISTRACIÓN</span></div>
          <h1 className="text-2xl font-bold text-[#212121] leading-none mb-1" style={{ ...COND, letterSpacing: "0.05em" }}>RESUMEN OPERATIVO</h1>
          <p className="text-xs text-[#424242]" style={MONO}>{new Date().toLocaleDateString("es-EC", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}</p>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
          {cards.map(card => (
            <div key={card.label} className="bg-white rounded-xl border border-[#ECEFF1] p-4 shadow-sm relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-1 rounded-t-xl" style={{ backgroundColor: card.color }} />
              <p className="text-[8px] text-[#37474F] tracking-widest mb-2 mt-0.5" style={MONO}>{card.label}</p>
              <p className="text-4xl font-bold leading-none mb-1" style={{ ...COND, color: card.color }}>{card.value}</p>
              <p className="text-[9px] text-[#37474F]" style={MONO}>{card.sub}</p>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-5">
          <div className="bg-white rounded-xl border border-[#ECEFF1] p-4 shadow-sm relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 rounded-t-xl bg-[#2196F3]" />
            <p className="text-[8px] text-[#37474F] tracking-widest mb-2 mt-0.5" style={MONO}>CIUDADANOS AFECTADOS</p>
            <p className="text-4xl font-bold text-[#2196F3] leading-none mb-1" style={COND}>{totalAffected.toLocaleString("es-EC")}</p>
            <p className="text-[9px] text-[#37474F]" style={MONO}>estimado acumulado activo</p>
          </div>
          <div className="md:col-span-2 bg-white rounded-xl border border-[#ECEFF1] p-4 shadow-sm">
            <p className="text-[8px] text-[#37474F] tracking-widest mb-3" style={MONO}>INCIDENTES POR TIPO</p>
            <div className="space-y-2.5">
              {(Object.entries(typeBreakdown) as [IncidentType, number][]).map(([type, count]) => {
                const Icon = TYPE_ICONS[type]; const pct = Math.round((count / INCIDENTS.length) * 100);
                return (
                  <div key={type} className="flex items-center gap-3">
                    <Icon className="w-3.5 h-3.5 text-[#37474F] shrink-0" />
                    <span className="text-[9px] text-[#37474F] w-16 sm:w-20 shrink-0" style={MONO}>{type}</span>
                    <div className="flex-1 h-1.5 bg-[#F5F7FA] rounded-full overflow-hidden">
                      <div className="h-full bg-[#1565C0] rounded-full" style={{ width: `${pct}%`, opacity: 0.7 }} />
                    </div>
                    <span className="text-[9px] text-[#37474F] w-4 text-right shrink-0" style={MONO}>{count}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Desktop table */}
        <div className="hidden md:block bg-white rounded-xl border border-[#ECEFF1] shadow-sm overflow-hidden">
          <div className="px-5 py-3 border-b border-[#ECEFF1] bg-[#F5F7FA] flex items-center justify-between">
            <div className="flex items-center gap-2"><FileText className="w-3.5 h-3.5 text-[#37474F]" /><span className="text-[9px] text-[#37474F] tracking-widest" style={MONO}>REGISTRO COMPLETO</span></div>
            <span className="text-[8px] text-[#37474F]" style={MONO}>{INCIDENTS.length} registros</span>
          </div>
          <div className="overflow-x-auto">
            <div className="min-w-[600px]">
              <div className="grid px-5 py-2 border-b border-[#ECEFF1] bg-[#FAFBFC] text-[7px] text-[#37474F] tracking-widest" style={{ gridTemplateColumns: "80px 1fr 130px 90px 110px 130px", ...MONO }}>
                <span>ID</span><span>INCIDENTE</span><span>UBICACIÓN</span><span>SEVERIDAD</span><span>ESTADO</span><span>UNIDAD</span>
              </div>
              {INCIDENTS.map((inc, idx) => {
                const col = sevStyle(inc.severity); const stat = statusCfg(inc.status); const Icon = TYPE_ICONS[inc.type];
                return (
                  <div key={inc.id} className={`grid px-5 py-3 hover:bg-[#F5F7FA] transition-colors items-center ${idx < INCIDENTS.length - 1 ? "border-b border-[#F5F7FA]" : ""}`} style={{ gridTemplateColumns: "80px 1fr 130px 90px 110px 130px" }}>
                    <span className="text-[9px] text-[#37474F]" style={MONO}>{inc.id}</span>
                    <div className="flex items-center gap-2 pr-4 min-w-0"><Icon className={`w-3 h-3 shrink-0 ${col.text}`} /><span className="text-xs text-[#37474F] font-medium truncate">{inc.title}</span></div>
                    <span className="text-[9px] text-[#37474F] truncate pr-2" style={MONO}>{inc.location.split(",")[0]}</span>
                    <div className="flex items-center gap-1.5"><div className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: col.dot }} /><span className={`text-[8px] ${col.text}`} style={MONO}>{inc.severity}</span></div>
                    <span className={`text-[8px] px-1.5 py-0.5 rounded-full w-fit ${stat.bgCls}`} style={MONO}>{stat.label}</span>
                    <span className="text-[9px] text-[#37474F] truncate" style={MONO}>{inc.assignedUnit || "—"}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Mobile cards */}
        <div className="md:hidden space-y-3">
          <div className="flex items-center gap-2 mb-1"><FileText className="w-3.5 h-3.5 text-[#37474F]" /><span className="text-[9px] text-[#37474F] tracking-widest" style={MONO}>TODOS LOS INCIDENTES</span></div>
          {INCIDENTS.map(inc => {
            const col = sevStyle(inc.severity); const stat = statusCfg(inc.status); const Icon = TYPE_ICONS[inc.type];
            return (
              <div key={inc.id} className="bg-white rounded-xl border border-[#ECEFF1] shadow-sm overflow-hidden">
                <div className="h-1" style={{ backgroundColor: col.dot }} />
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2"><Icon className={`w-4 h-4 ${col.text}`} /><span className="text-[9px] text-[#37474F]" style={MONO}>{inc.id}</span></div>
                    <div className="flex gap-1.5"><span className={`text-[8px] px-1.5 py-0.5 rounded-full border ${col.badgeCls}`} style={MONO}>{col.label}</span><span className={`text-[8px] px-1.5 py-0.5 rounded-full ${stat.bgCls}`} style={MONO}>{stat.label}</span></div>
                  </div>
                  <p className="text-sm font-semibold text-[#212121] mb-1">{inc.title}</p>
                  <p className="text-[10px] text-[#37474F]" style={MONO}>{inc.location.split(",")[0]}</p>
                  {inc.assignedUnit && <p className="text-[10px] text-[#37474F] mt-0.5" style={MONO}>Unidad: {inc.assignedUnit}</p>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </main>
  );
}

// ─── Status Bar ───────────────────────────────────────────────────────────────

function StatusBar() {
  return (
    <footer className="hidden md:flex shrink-0 h-6 bg-[#1565C0] border-t border-[#0D47A1] items-center px-4 gap-4" aria-label="Barra de estado">
      <div className="flex items-center gap-1.5"><div className="w-1.5 h-1.5 rounded-full bg-[#4CAF50]" /><span className="text-[7px] text-blue-200" style={MONO}>SISTEMA OPERATIVO</span></div>
      <div className="h-3 w-px bg-blue-400/30" />
      <span className="text-[7px] text-blue-300" style={MONO}>api-emergency-prod-01 · LATENCIA: 42ms</span>
      <div className="flex-1" />
      <span className="text-[7px] text-blue-300" style={MONO}>Acerca de: SIGEC v2.4.1 — Sistema de Emergencias — MUNICIPIO DE QUITO</span>
    </footer>
  );
}

// ─── Prototype transition config ──────────────────────────────────────────────

const SCREEN_TRANSITION = { initial: { opacity: 0, scale: 0.98 }, animate: { opacity: 1, scale: 1 }, exit: { opacity: 0, scale: 0.98 }, transition: { duration: 0.28, ease: [0.4, 0, 0.2, 1] } };
const CONTENT_TRANSITION = { initial: { opacity: 0, y: 6 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -6 }, transition: { duration: 0.2, ease: "easeOut" } };

// ─── App Root ─────────────────────────────────────────────────────────────────

function AppContent() {
  const navigate = useNavigate();
  const [authScreen, setAuthScreen] = useState<AuthScreen>("select");
  const [prevAuthScreen, setPrevAuthScreen] = useState<AuthScreen | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [role, setRole] = useState<Role>("ciudadano");
  const [userName, setUserName] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>("INC-2847");
  const [notifications, setNotifications] = useState<Record<Role, NotificationItem[]>>(INITIAL_NOTIFICATIONS);
  const [accessibilityEnhanced, setAccessibilityEnhanced] = useState(false);
  const [hearingImpaired, setHearingImpaired] = useState(false);
  const [speechEnabled, setSpeechEnabled] = useState(false);
  const [caption, setCaption] = useState("");
  const [speechWarning, setSpeechWarning] = useState<string | null>(null);
  const speechEnabledRef = useRef(false);

  useEffect(() => {
    const handler = () => setSpeechWarning(
      "No se pudo reproducir la lectura por voz: tu navegador o sistema operativo no tiene voces de síntesis instaladas. Probá en Chrome o Edge (Windows) o Safari/Chrome (Mac), o instalá una voz del sistema."
    );
    window.addEventListener("sigec-speech-error", handler);
    return () => window.removeEventListener("sigec-speech-error", handler);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("accessibility-active", accessibilityEnhanced);
    document.body.classList.toggle("accessibility-active", accessibilityEnhanced);
    document.body.classList.toggle("hearing-impaired-mode", hearingImpaired);
    return () => {
      document.documentElement.classList.remove("accessibility-active");
      document.body.classList.remove("accessibility-active");
      document.body.classList.remove("hearing-impaired-mode");
    };
  }, [accessibilityEnhanced, hearingImpaired]);

  // Description of the current screen used for both the audio reading and the
  // on-screen caption bar (so hearing-impaired users can read what is spoken).
  function describeScreen() {
    if (!isLoggedIn) {
      if (authScreen === "select") return "Sistema de Gestión de Emergencias Ciudadanas. ¿Cómo deseas acceder? Elegí entre acceso Ciudadano para reportar incidentes, Coordinador para el centro de operaciones, o Administrador para el panel de gestión.";
      if (authScreen === "ciudadano") return "Acceso ciudadano. Completá tu correo electrónico y contraseña para registrarte o ingresar y reportar incidentes en tu zona.";
      if (authScreen === "coordinador") return "Acceso coordinador. Ingresá tus credenciales y el código de acceso institucional para entrar al centro de operaciones.";
      if (authScreen === "administrador") return "Acceso administrador. Ingresá tus credenciales y el código de acceso institucional para entrar al panel de gestión.";
    }
    if (role === "ciudadano") return "Reporte ciudadano. Seleccioná el tipo de incidente para continuar. Las emergencias graves se envían automáticamente con tu ubicación GPS; los incidentes no graves requieren completar un formulario.";
    if (role === "coordinador") return "Panel del coordinador. Mapa operativo en tiempo real. Seleccioná un incidente de la lista o del mapa para ver el detalle y su historial.";
    return "Panel de administración. Resumen operativo con estadísticas de incidentes activos, en proceso y resueltos.";
  }

  // On every screen change, update the caption and (if audio is on) read it.
  // Uses a ref so toggling audio here doesn't re-trigger this effect.
  useEffect(() => {
    const text = describeScreen();
    setCaption(text);
    if (speechEnabledRef.current) speakText(text);
  }, [isLoggedIn, authScreen, role]);

  useEffect(() => () => stopSpeech(), []);

  // Toggling audio must happen inside the user gesture (Chrome blocks speech
  // synthesis that isn't started by a direct user interaction).
  function toggleSpeech() {
    const next = !speechEnabled;
    setSpeechEnabled(next);
    speechEnabledRef.current = next;
    setSpeechWarning(null);
    if (next) speakText(describeScreen());
    else stopSpeech();
  }
  function toggleAccessibility() { setAccessibilityEnhanced(prev => !prev); }
  function toggleHearing() { setHearingImpaired(prev => !prev); }

  function navigateToAuth(screen: AuthScreen) {
    setPrevAuthScreen(authScreen);
    setAuthScreen(screen);
  }
  function handleBack() {
    if (isLoggedIn) { setIsLoggedIn(false); setAuthScreen("select"); setSelectedId(null); return; }
    navigate("/");
  }
  function handleGoHome() { setIsLoggedIn(false); setAuthScreen("select"); setSelectedId(null); setPrevAuthScreen(null); navigate("/"); }
  function handleLogin(r: Role, name: string) { setRole(r); setUserName(name); setIsLoggedIn(true); }
  function handleLogout() { setIsLoggedIn(false); setAuthScreen("select"); setSelectedId(null); setPrevAuthScreen(null); navigate("/login"); }
  function markNotificationAsRead(id: string) {
    setNotifications(prev => ({ ...prev, [role]: prev[role].map(item => item.id === id ? { ...item, read: true } : item) }));
  }
  function markAllNotificationsAsRead() {
    setNotifications(prev => ({ ...prev, [role]: prev[role].map(item => ({ ...item, read: true })) }));
  }

  // Derive which auth screen key to use for AnimatePresence
  const authKey = isLoggedIn ? "app" : authScreen;

  return (
    <div className="size-full overflow-hidden max-w-screen" style={{ fontFamily: "'Inter', system-ui, sans-serif" }}>
      <AnimatePresence mode="wait">
        {!isLoggedIn ? (
          <motion.div key={authKey} {...SCREEN_TRANSITION} className="size-full">
            {authScreen === "select" && (
              <RoleSelectScreen
                onSelect={(s) => navigateToAuth(s)}
                onGoHome={() => navigate("/")}
                accessibilityEnhanced={accessibilityEnhanced}
                onToggleAccessibility={toggleAccessibility}
                hearingImpaired={hearingImpaired}
                onToggleHearingImpaired={toggleHearing}
                speechEnabled={speechEnabled}
                onToggleSpeech={toggleSpeech}
              />
            )}
            {authScreen === "ciudadano" && (
              <CitizenLoginScreen
                onBack={handleBack}
                onLogin={(name) => handleLogin("ciudadano", name)}
                accessibilityEnhanced={accessibilityEnhanced}
                onToggleAccessibility={toggleAccessibility}
                hearingImpaired={hearingImpaired}
                onToggleHearingImpaired={toggleHearing}
                speechEnabled={speechEnabled}
                onToggleSpeech={toggleSpeech}
              />
            )}
            {(authScreen === "coordinador" || authScreen === "administrador") && (
              <StaffLoginScreen
                role={authScreen}
                onBack={handleBack}
                onLogin={(name) => handleLogin(authScreen, name)}
                accessibilityEnhanced={accessibilityEnhanced}
                onToggleAccessibility={toggleAccessibility}
                hearingImpaired={hearingImpaired}
                onToggleHearingImpaired={toggleHearing}
                speechEnabled={speechEnabled}
                onToggleSpeech={toggleSpeech}
              />
            )}
          </motion.div>
        ) : (
          <motion.div key="app" {...SCREEN_TRANSITION} className="size-full flex flex-col overflow-hidden">
            <Header
              role={role}
              userName={userName}
              onLogout={handleLogout}
              notifications={notifications[role]}
              onMarkRead={markNotificationAsRead}
              onMarkAllRead={markAllNotificationsAsRead}
              accessibilityEnhanced={accessibilityEnhanced}
              onToggleAccessibility={toggleAccessibility}
              hearingImpaired={hearingImpaired}
              onToggleHearingImpaired={toggleHearing}
              speechEnabled={speechEnabled}
              onToggleSpeech={toggleSpeech}
            />

            <div className="flex-1 min-h-0 overflow-hidden">
              <AnimatePresence mode="wait">
                {role === "coordinador" && (
                  <motion.div key="coord" {...CONTENT_TRANSITION} className="h-full flex flex-col overflow-hidden">
                    <CoordinatorView selectedId={selectedId} setSelectedId={setSelectedId} onBack={handleBack} onHome={handleGoHome} />
                  </motion.div>
                )}
                {role === "ciudadano" && (
                  <motion.div key="ciud" {...CONTENT_TRANSITION} className="h-full flex flex-col overflow-hidden">
                    <CitizenView onBack={handleBack} onHome={handleGoHome} />
                  </motion.div>
                )}
                {role === "administrador" && (
                  <motion.div key="admin" {...CONTENT_TRANSITION} className="h-full flex flex-col overflow-hidden">
                    <AdminView onBack={handleBack} onHome={handleGoHome} />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <StatusBar />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Warning shown when the browser cannot play the audio reading */}
      {speechWarning && (
        <div className="fixed inset-x-0 top-0 z-[70] flex justify-center px-3 pt-3 pointer-events-none">
          <div className="app-caption-bar pointer-events-auto w-full max-w-2xl rounded-xl border border-[#E65100] bg-[#FFF3E0] px-4 py-3 shadow-2xl">
            <div className="flex items-start gap-2">
              <span className="mt-0.5 w-2 h-2 rounded-full bg-[#E65100] shrink-0" />
              <p className="text-sm text-[#8A3B00] leading-snug flex-1">{speechWarning}</p>
              <button
                type="button"
                onClick={() => setSpeechWarning(null)}
                className="text-[10px] font-bold text-[#E65100] hover:text-[#8A3B00]"
                style={MONO}
                aria-label="Cerrar aviso"
              >
                ✕
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Live caption / subtitle bar — audio reading and hearing-impaired mode */}
      {(hearingImpaired || speechEnabled) && caption && (
        <div className="app-caption-bar fixed inset-x-0 bottom-8 md:bottom-9 z-[60] flex justify-center px-3 pointer-events-none pb-[var(--sab,0px)]">
          <div className="pointer-events-auto w-full max-w-3xl rounded-xl border border-[#1565C0] bg-[#0D2A54]/95 px-4 py-3 shadow-2xl backdrop-blur-sm">
            <div className="flex items-center gap-2 mb-1.5">
              <span className="w-2 h-2 rounded-full bg-[#4CAF50] animate-pulse" />
              <span className="text-[10px] font-bold tracking-widest text-blue-100" style={MONO}>
                {speechEnabled && hearingImpaired ? "AUDIO + SUBTÍTULOS" : speechEnabled ? "LECTURA POR VOZ" : "SUBTÍTULOS"}
              </span>
              <button
                type="button"
                onClick={() => setCaption("")}
                className="ml-auto text-[10px] text-blue-200 hover:text-white transition-colors"
                style={MONO}
                aria-label="Cerrar subtítulo"
              >
                CERRAR ✕
              </button>
            </div>
            <p className="text-sm text-white leading-snug">{caption}</p>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<AppContent />} />
      </Routes>
    </BrowserRouter>
  );
}
