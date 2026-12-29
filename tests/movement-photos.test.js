'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const movement = require('../js/movement-photos.js');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
test('approved movement photo resolves by exercise title', () => {
  assert.equal(movement.get('Doorway Chest Stretch').src, 'assets/movement/doorway-chest-stretch.webp');
  assert.equal(movement.get('DOORWAY chest stretch').src, movement.get('Doorway Chest Stretch').src);
  assert.equal(movement.get('a nonexistent workout'), null);
});
test('each movement photo path points to a valid WebP image', () => {
  for (const key of Object.keys(movement.photos)) {
    const asset = movement.get(key);
    assert.match(asset.src, /^assets\/movement\/[a-z0-9-]+\.webp$/);
    const data = fs.readFileSync(path.join(root, asset.src));
    assert.equal(data.subarray(0,4).toString(), 'RIFF');
    assert.equal(data.subarray(8,12).toString(), 'WEBP');
  }
});
test('existing uploaded photos are selected ahead of default artwork', () => {
  assert.match(html, /const imgSrc = customImg \|\| movementPhoto\?\.src/);
  assert.match(html, /fetchDiagramFromCloud\(exId\)/);
  assert.match(html, /delete state\.customDiagrams\[exId\]/);
  assert.match(html, /js\/movement-photos\.js\?v=3/);
});
test('every registered and legacy workout title has a built-in movement photo', () => {
  const context = vm.createContext({});
  vm.runInContext('window = globalThis;', context);
  for (const file of ['weight-loss-program', 'performance-program', 'program-data']) {
    vm.runInContext(fs.readFileSync(path.join(root, 'js', file + '.js'), 'utf8'), context);
  }
  const start = html.indexOf('const WORKOUTS =');
  const end = html.indexOf('\nconst {', start);
  const legacy = vm.runInContext(html.slice(start,end) + '\nWORKOUTS;', context);
  const programData = context.buildProgramData(legacy);
  const workoutLists = [...Object.values(legacy), ...Object.values(programData.PROGRAM_TEMPLATES).flatMap(t=>Object.values(t.weeks).flatMap(w=>Object.values(w)))];
  const names = new Set(workoutLists.flatMap(rows=>rows.map(e=>e.exercise).filter(Boolean)));
  const missing=[...names].filter(name=>!movement.get(name));
  assert.deepEqual(missing, [], 'Missing photos: ' + missing.join(', '));
});
test('movement detail renders the default, preserves local and synced custom photos, and falls back safely', async () => {
  const start=html.indexOf('async function openExerciseDetail(');
  const end=html.indexOf('function triggerDiagramUpload(',start);
  const detailFn=html.slice(start,end);
  const nodes={detailView:{classList:{add(){}},setAttribute(){}},detailContent:{innerHTML:''}};
  const state={week:1,customDiagrams:{}};
  let name='Doorway Chest Stretch',cloud=null, syncKey=null;
  const custom='data:image/png;base64,USER_PHOTO';
  const build=()=>new Function('state','getActiveProgramId','getExerciseForDayIndex','getExState','getExerciseId','EX_DESC','currentSyncKey','fetchDiagramFromCloud','localStorage','getWorkoutHistory','document','window',detailFn+'\nreturn openExerciseDetail;')(
    state,()=> 'weight-loss-strength-v1',()=>({exercise:name}),()=>({}),movement.normalize,{},syncKey,async()=>cloud,{setItem(){}},()=>[],{getElementById:id=>nodes[id],body:{classList:{add(){}}}},{FidnessMovementPhotos:movement});
  await build()('Monday',0);
  assert.match(nodes.detailContent.innerHTML,/src="assets\/movement\/doorway-chest-stretch\.webp"/);
  assert.doesNotMatch(nodes.detailContent.innerHTML,/Remove<\/button>/);
  state.customDiagrams[movement.normalize(name)]=custom;
  await build()('Monday',0);
  assert.match(nodes.detailContent.innerHTML,/src="data:image\/png;base64,USER_PHOTO"/);
  assert.doesNotMatch(nodes.detailContent.innerHTML,/src="assets\/movement\/doorway-chest-stretch\.webp"/);
  delete state.customDiagrams[movement.normalize(name)];
  syncKey='test'; cloud=custom;
  await build()('Monday',0);
  assert.equal(state.customDiagrams[movement.normalize(name)],custom);
  assert.match(nodes.detailContent.innerHTML,/src="data:image\/png;base64,USER_PHOTO"/);
  syncKey=null; name='Unlisted custom workout';
  await build()('Monday',0);
  assert.match(nodes.detailContent.innerHTML,/Movement animation/);
});

test('date-specific recovery exercises all have movement photos', () => {
  const weightLoss = require('../js/weight-loss-program.js');
  const rows = weightLoss.toLegacyWorkout('Tuesday',5,'2026-12-29');
  assert.deepEqual(rows.filter(row => !movement.get(row.exercise)).map(row => row.exercise), []);
});
