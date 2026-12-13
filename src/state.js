import { missions, worlds } from '../data/curriculum/index.js';
import { byMediaId } from '../data/media/index.js';
import { immersionAchievements, sanitizeImmersion } from './immersion-progress.js';

const storageKey = 'haiti-adventure-v2';
export const intervals = [1, 2, 4, 7, 14, 30];
export const xpValues = {song:10, cartoon:20, daily:20, answer:25, lesson:50, weekly:100, boss:250, film:50, episode:25, story:20};
export const equipment = [
  {id:'compass', name:'Trail Compass', icon:'compass', world:-1},
  {id:'boots', name:'Savanna Boots', icon:'boots', world:0},
  {id:'chest', name:'Village Keepsake', icon:'chest', world:1},
  {id:'flag', name:'Market Pennant', icon:'flag', world:2},
  {id:'star', name:'Waterhole Star', icon:'star', world:3},
  {id:'trophy', name:'Sunset Crest', icon:'trophy', world:4},
];
export const achievements = [
  ['first','First Steps','Earn any XP.', s=>totalXP(s)>0],
  ['lesson','Trailblazer','Complete a main mission.', s=>count(s,'lesson:')>0],
  ['streak','Three Suns','Learn on three consecutive days.', s=>bestStreak(s)>=3],
  ['media','Gathering Regular','Complete five immersion resources.', s=>count(s,'media:')>=5],
  ['boss','Found Your Voice','Complete a conversation boss.', s=>count(s,'boss:')>0],
  ['all','Across the Savanna','Complete all twelve missions.', s=>count(s,'lesson:')===12],
  ...immersionAchievements.map(([id,name,description,icon,unlocked])=>[id,name,description,unlocked,icon]),
];
export const initialState = () => ({
  version:2, ledger:{}, reviews:{}, cards:[], audioIds:[], plans:{}, timers:{}, partner:{},
  immersion:{items:{},challenges:{}},
  settings:{sound:false, motion:true, mode:'quick', avatar:'compass', color:'#4b512b', name:'Explorer', hideReligious:false},
});

export function dayKey(date = new Date()) {
  const part = n => String(n).padStart(2,'0');
  return `${date.getFullYear()}-${part(date.getMonth()+1)}-${part(date.getDate())}`;
}
export function shiftDay(day, countOfDays) {
  const [year,month,date] = day.split('-').map(Number);
  return dayKey(new Date(year,month-1,date+countOfDays,12));
}
export function weekKey(date = new Date()) {
  return shiftDay(dayKey(date), -((date.getDay()+6)%7));
}
export const totalXP = state => Object.values(state.ledger).reduce((sum, item) => sum + item.xp,0);
export const level = xp => 1 + Math.floor(xp/150);
export const done = (state,id) => Object.hasOwn(state.ledger,id);
export const count = (state,prefix) => Object.keys(state.ledger).filter(key=>key.startsWith(prefix)).length;
export function award(state, id, type, now = new Date()) {
  if (done(state,id)) return false;
  state.ledger[id] = {xp:xpValues[type] ?? 0, date:dayKey(now)};
  return true;
}
export function daysActive(state) {
  return new Set(Object.values(state.ledger).map(item=>item.date));
}
export function streak(state, now = new Date()) {
  const active = daysActive(state), today = dayKey(now);
  let length = 0, cursor = active.has(today) ? today : shiftDay(today,-1);
  while (active.has(cursor)) {
    length++;
    cursor = shiftDay(cursor,-1);
  }
  return length;
}
function bestStreak(state) {
  const active = [...daysActive(state)].sort();
  let best = 0, current = 0, previous;
  for (const day of active) {
    current = previous && shiftDay(previous,1)===day ? current+1 : 1;
    best = Math.max(best,current);
    previous = day;
  }
  return best;
}
export function weeklyDays(state, date = new Date()) {
  const begin = weekKey(date), today = dayKey(date);
  return new Set(Object.entries(state.ledger).filter(([id,item]) =>
    id.startsWith('day:') && item.date>=begin && item.date<=today).map(([,item])=>item.date)).size;
}
export const unlockedWorld = (state,index) => index===0 || done(state,`boss:${index-1}`);
export const unlockedMission = (state,mission) => unlockedWorld(state,mission.world) &&
  (mission.id===0 || done(state,`lesson:${mission.id-1}`));
export const bossReady = (state,index) => unlockedWorld(state,index) &&
  missions.filter(m=>m.world===index).every(m=>done(state,`lesson:${m.id}`));
export const nextMission = state => missions.find(m=>unlockedMission(state,m)&&!done(state,`lesson:${m.id}`));
export const nextBoss = state => worlds.findIndex((_,i)=>bossReady(state,i)&&!done(state,`boss:${i}`));
export function review(state,id,known,date = new Date()) {
  const prior = state.reviews[id];
  const today = dayKey(date);
  if (known && prior?.due > today) return;
  const step = known ? Math.min((prior?.step ?? -1)+1, intervals.length-1) : 0;
  state.reviews[id] = {step,due:shiftDay(today,intervals[step])};
}
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const dictionary = (value, valid) => Object.fromEntries(
  Object.entries(value && typeof value==='object' ? value : {})
    .filter(([id,item])=>id.length<=160 && valid(item,id)));
const cleanString = (value,max) => typeof value==='string' ? value.slice(0,max) : '';
export function validateState(input) {
  if (!input || input.version!==2 || !input.ledger || Array.isArray(input.ledger) || typeof input.ledger!=='object') {
    throw new Error('Choose a HAI TI! version 2 progress backup.');
  }
  const clean = initialState();
  clean.ledger = dictionary(input.ledger, item=>item && [...Object.values(xpValues),0].includes(item.xp) && datePattern.test(item.date));
  clean.immersion = sanitizeImmersion(input.immersion);
  clean.reviews = dictionary(input.reviews, item=>item && Number.isInteger(item.step) && item.step>=0 && item.step<intervals.length && datePattern.test(item.due));
  clean.plans = dictionary(input.plans, (item,id)=>datePattern.test(id) && Number.isInteger(item) && missions[item]);
  clean.timers = dictionary(input.timers, item=>item && Number.isFinite(item.elapsed) && item.elapsed>=0 && (item.start===null || Number.isFinite(item.start)));
  clean.partner = Object.fromEntries(Object.entries(dictionary(input.partner, item=>typeof item==='string')).map(([id,note])=>[id,note.slice(0,600)]));
  clean.cards = Array.isArray(input.cards) ? input.cards.slice(0,1000).filter(card=>
    card && /^custom-[a-zA-Z0-9-]+$/.test(card.id) && typeof card.term==='string' && typeof card.gloss==='string' &&
    card.term.trim() && card.gloss.trim()).map(card=>({
      id:card.id,term:card.term.slice(0,180),gloss:card.gloss.slice(0,240),partner:card.partner===true,
      ...(byMediaId.has(card.mediaId)?{
        mediaId:card.mediaId,timestamp:cleanString(card.timestamp,20),notes:cleanString(card.notes,1000),
      }:{}),
    })) : [];
  clean.audioIds = Array.isArray(input.audioIds) ? [...new Set(input.audioIds.filter(id=>typeof id==='string' && id.length<=160))] : [];
  const settings = input.settings ?? {};
  clean.settings = {
    sound:settings.sound===true,motion:settings.motion!==false,hideReligious:settings.hideReligious===true,
    mode:['quick','standard','full'].includes(settings.mode) ? settings.mode : 'quick',
    name:cleanString(settings.name,36).trim() || 'Explorer',
    color:/^#[0-9a-f]{6}$/i.test(settings.color) ? settings.color : clean.settings.color,
    avatar:equipment.some(e=>e.id===settings.avatar && (e.world<0 || done(clean,`chest:${e.world}`))) ? settings.avatar : 'compass',
  };
  return clean;
}
export function load() {
  try {
    const raw = localStorage.getItem(storageKey);
    return raw ? validateState(JSON.parse(raw)) : initialState();
  } catch {
    return initialState();
  }
}
export function save(state) {
  localStorage.setItem(storageKey,JSON.stringify(state));
}
