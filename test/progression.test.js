import test from 'node:test';
import assert from 'node:assert/strict';
import * as p from '../src/state.js';
import {missions,worlds} from '../data/curriculum/index.js';
import {exerciseSet,quickQuiz} from '../data/exercises/index.js';
import {vocabulary} from '../data/vocabulary/index.js';
import {media} from '../data/media/index.js';
import {modes} from '../data/quests/index.js';

test('award each activity once and level up every 150 XP',()=>{
  const state=p.initialState();
  for (const [type,xp] of Object.entries(p.xpValues)) {
    assert.equal(p.award(state,type,type),true);
    assert.equal(state.ledger[type].xp,xp);
    assert.equal(p.award(state,type,type),false);
  }
  assert.equal(p.totalXP(state),475);
  assert.equal(p.level(149),1);
  assert.equal(p.level(150),2);
  assert.equal(p.level(450),4);
});

test('mission and real conversation gates unlock all five regions in order',()=>{
  const state=p.initialState();
  assert.equal(p.nextMission(state).id,0);
  assert.equal(p.unlockedMission(state,missions[1]),false);
  worlds.forEach((_,index)=>{
    assert.equal(p.unlockedWorld(state,index),true);
    assert.equal(p.bossReady(state,index),false);
    for(const mission of missions.filter(m=>m.world===index)) {
      assert.equal(p.nextMission(state).id,mission.id);
      p.award(state,`lesson:${mission.id}`,'lesson');
    }
    assert.equal(p.bossReady(state,index),true);
    assert.equal(p.nextBoss(state),index);
    assert.equal(p.nextMission(state),undefined);
    p.award(state,`boss:${index}`,'boss');
  });
  assert.equal(p.nextBoss(state),-1);
  assert.equal(p.count(state,'lesson:'),12);
});

test('local dates, Monday weeks, distinct quest days, and streak gaps',()=>{
  const state=p.initialState();
  const day=d=>new Date(2026,11,d,23,59);
  assert.equal(p.weekKey(day(6)),'2026-11-30');
  assert.equal(p.weekKey(day(7)),'2026-12-07');
  assert.equal(p.shiftDay('2026-12-31',1),'2027-01-01');
  for(const d of [7,8,9]) {
    const key=p.dayKey(day(d));
    p.award(state,`day:${key}:study`,'daily',day(d));
    p.award(state,`day:${key}:speak`,'daily',day(d));
  }
  assert.equal(p.weeklyDays(state,day(9)),3);
  assert.equal(p.weeklyDays(state,day(14)),0);
  assert.equal(p.streak(state,day(10)),3);
  assert.equal(p.streak(state,day(11)),0);
  assert.equal(p.achievements.find(([id])=>id==='streak')[3](state),true);
});

test('review grows through the six intervals and forgotten cards go back to tomorrow',()=>{
  const state=p.initialState();
  let now=new Date(2026,11,13,9);
  for(const days of [1,2,4,7,14,30,30]) {
    p.review(state,'card',true,now);
    const due=p.shiftDay(p.dayKey(now),days);
    assert.equal(state.reviews.card.due,due);
    p.review(state,'card',true,now);
    assert.equal(state.reviews.card.due,due);
    now=new Date(due+'T09:00:00');
  }
  p.review(state,'card',false,now);
  assert.deepEqual(state.reviews.card,{step:0,due:p.shiftDay(p.dayKey(now),1)});
});

test('lesson sources, immersion IDs, and daily durations are consistent',()=>{
  for(const mission of missions) {
    const set=exerciseSet(mission);
    const words=vocabulary.filter(card=>card.mission===mission.id);
    assert.ok(set.length>=4);
    assert.ok(words.length>=5);
    assert.ok(quickQuiz(words).every(item=>item.options.includes(item.answer)));
    assert.ok(set.every(item=>item.source.includes('Hai ti!')));
  }
  assert.equal(new Set(media.map(item=>item.id)).size, media.length);
  assert.ok(media.filter(item=>item.category==='Music').length>=10);
  Object.values(modes).forEach(mode=>assert.equal(mode.minutes.reduce((a,b)=>a+b),mode.total));
});

test('validate backups and reject invalid equipment and XP',()=>{
  assert.throws(()=>p.validateState({version:1}));
  const state=p.initialState();
  p.award(state,'lesson:0','lesson');
  assert.deepEqual(p.validateState(JSON.parse(JSON.stringify(state))),state);
  state.ledger.forged={xp:100000,date:'2026-12-13'};
  state.settings.avatar='trophy';
  const restored=p.validateState(state);
  assert.equal(p.totalXP(restored),50);
  assert.equal(restored.settings.avatar,'compass');
});
