'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('every inline index script parses as JavaScript', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const inlineScripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)]
    .map(match => match[1])
    .filter(source => source.trim());

  assert.ok(inlineScripts.length > 0);
  inlineScripts.forEach(source => assert.doesNotThrow(() => new Function(source)));
});

test('mission dashboard assets load before the main inline application', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const recordsIndex = html.indexOf('js/mission-records.js');
  const dashboardIndex = html.indexOf('js/mission-dashboard.js');
  const appIndex = html.indexOf('const APP_VERSION =');
  assert.ok(recordsIndex > 0);
  assert.ok(dashboardIndex > recordsIndex);
  assert.ok(appIndex > dashboardIndex);
  assert.match(html, /css\/mission-dashboard\.css/);
});

test('workout completion is isolated by session date, exercise identity and restart', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const source = html.slice(html.indexOf('  function getWorkoutSessionPrefix('), html.indexOf('  function markExerciseCompleteFromLog('));
  const state = {week:1,data:{'w1_weight-loss-strength-v1_Wednesday_0':{done:true}},ui:{phaseCollapsed:{},completedCelebrations:{}},history:[{exercise:'Lat Pulldown',weight:'130'}]};
  let date = '2026-12-02', identity = 'pulldown';
  const api = new Function('state','getActiveProgramId','getViewDateISO','getExerciseForDayIndex','save','showCompletedOverride', source+'\nreturn {getKey,getExState,setExState,beginFreshWorkoutSession};')(state,()=> 'weight-loss-strength-v1',()=>date,()=>({activityId:identity}),()=>{},false);
  assert.equal(api.getExState('Wednesday',0).done,false);
  api.setExState('Wednesday',0,{done:true});
  assert.equal(api.getExState('Wednesday',0).done,true);
  identity='row'; assert.equal(api.getExState('Wednesday',0).done,false);
  identity='pulldown'; date='2026-12-09'; assert.equal(api.getExState('Wednesday',0).done,false);
  date='2026-12-02'; assert.equal(api.getExState('Wednesday',0).done,true);
  api.beginFreshWorkoutSession(); assert.equal(api.getExState('Wednesday',0).done,false);
  assert.deepEqual(state.history,[{exercise:'Lat Pulldown',weight:'130'}]);
  assert.equal(state.data['w1_weight-loss-strength-v1_Wednesday_0'].done,true);
});
