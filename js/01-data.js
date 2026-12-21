/* =========================================================
   FÚTBOL GLORY v7 - 01 · Datos globales y carga de JSON
   ========================================================= */

const SAVE_KEY = 'futbol_glory_v7';

/* ===== DATOS GLOBALES (se rellenan con fetch en 02-utils.js) ===== */
let LEAGUES = [];
let AMISTAR_LEVELS = [];
let EUROPE_TEAMS = [];
let CLUB_COLORS = {};
let PROFILES = [];
let ATTR_NAMES = {};
let FIRST_NAMES = [];
let LAST_NAMES = [];
let POSITIONS = [];
let REGIONAL_NAMES = {};
let FORMATIONS = [];
let STYLES = [];
let VIDA_CATS = {};
let ACHIEVEMENTS = [];
let EVENT_TEXTS = {};
let STAFF_OPTIONS = [];
let SPONSOR_BRANDS = [];
let NICKNAMES = [];

/* ===== ESTADO GLOBAL ===== */
let game = null;
let selectedProfile = null;
let baseAttrs = {};
let extraPoints = 0;
let selectedDifficulty = 'normal';
let soundEnabled = false;
let audioCtx = null;