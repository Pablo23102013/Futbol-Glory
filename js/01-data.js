/* FÚTBOL GLORY v7.1 · 01 · Datos globales */
const SAVE_KEY = 'futbol_glory_v71';
let LEAGUES = [], AMISTAR_LEVELS = [], EUROPE_TEAMS = [], CLUB_COLORS = {}, PROFILES = [];
let ATTR_NAMES = {}, FIRST_NAMES = [], LAST_NAMES = [], POSITIONS = [], REGIONAL_NAMES = {};
let FORMATIONS = [], STYLES = [], VIDA_CATS = {}, ACHIEVEMENTS = [], EVENT_TEXTS = {};
let STAFF_OPTIONS = [], SPONSOR_BRANDS = [], NICKNAMES = [];
let game = null, selectedProfile = null, baseAttrs = {}, extraPoints = 0;
let selectedDifficulty = 'normal', soundEnabled = false, audioCtx = null;
let currentTab = 'dashboard';