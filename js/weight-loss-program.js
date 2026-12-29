(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.FidnessWeightLossProgram = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const PROGRAM_ID = 'weight-loss-strength-v1';
  const REVIEW_INTERVAL_WEEKS = 6;
  const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  const knee = 'Use only a pain-free/tolerated range; avoid forcing deep knee flexion. Stop or substitute for sharp pain.';
  const progression = 'Double progression: reach the top of the rep range on every prescribed set with clean technique and appropriate RIR before increasing load next session; then return toward the lower rep limit. No fixed weights or required failure.';
  // Conservative activity budget: top reps at 4 sec/rep, both sides,
  // full rest, 30 sec logging/setup per set, and 15 sec to switch sides.
  function activityBudgetMinutes(a) {
    const range = String(a.reps || '').match(/\d+/g);
    if (!range || a.category === 'Cardio' || a.type === 'cooldown' || a.type === 'warmup' || String(a.reps).includes('min')) return a.durationMinutes;
    const reps = Number(range[1] || range[0]);
    const perSide = String(a.reps).includes('/side');
    const workSeconds = String(a.reps).includes('sec') ? reps : reps * 4;
    return (a.sets * (workSeconds * (perSide ? 2 : 1) + 30 + (perSide ? 15 : 0)) + Math.max(0, a.sets - 1) * (a.restSeconds || 0)) / 60;
  }
  function entry(day, exerciseId, title, sets, reps, restSeconds = 60, equipment = 'Bodyweight', category = 'Strength', notes = '', substitutions = [], type = 'strength') {
    return { id: `wls-${day}-${exerciseId}`, exerciseId, title, type, durationMinutes: type === 'strength' ? (sets * (reps.includes('/side') ? 1 : 0.65) + Math.max(0, sets - 1) * restSeconds / 60) : 2,
      sets, reps, restSeconds, targetRir: type === 'strength' ? { default: '2-3' } : null, tempo: 'Controlled', equipment, category, notes, substitutions, required: true };
  }
  function cardio(day, suffix, title, minutes, notes = '', substitutions = ['Recumbent Bike']) {
    return { id: `wls-${day}-${suffix}`, exerciseId: suffix, title, type: 'walk', category: 'Cardio', durationMinutes: minutes, equipment: 'Stationary Bike / Recumbent Bike / Treadmill', notes: `${notes} No running or HIIT. Bike is the default low-impact fallback; incline walking is optional only when knee-tolerated. ${knee}`, substitutions, metrics: ['time', 'speed', 'incline', 'distance'], required: true };
  }
  const s = entry;
  const core = (d, id, title, reps, equipment = 'Bodyweight') => s(d,id,title,3,reps,45,equipment,'Core','Stop the set when trunk position or control deteriorates.');
  const dynamicWarmup = d => s(d,'dynamic-mobility','Dynamic Stretching / Mobility',1,'3-5 min',0,'Bodyweight','Warm-up','Dynamic movements before incline walking.',[],'warmup');
  const inclineWarmup = (d, suffix='incline-warmup') => cardio(d,suffix,'Incline Treadmill Warm-Up',10,'Easy effort, approximately 2.5-3.0 mph at 3-6% incline as tolerated. RPE 3-4.');
  const upperWarmup = d => [dynamicWarmup(d),inclineWarmup(d), {...s(d,'shoulder-mobility','Shoulder Mobility / Warm-Up Sets',1,'Controlled warm-up',0,'Bodyweight / Light Weights','Warm-up','Use light rehearsal sets before working loads.',[],'warmup'), durationMinutes: 3}];

  const lift=(d,id,title,sets,reps,rest,equipment='Machine',category='Strength',notes='',subs=[])=>s(d,id,title,sets,reps,rest,equipment,category,notes,subs);
  const mob=(d,id,title,sets,reps)=>({...s(d,id,title,sets,reps,15,'Bodyweight','Stretches',knee,[],'mobility'),durationMinutes:2.5});
  const warm=(d,distance,minutes,heavy=true)=>[dynamicWarmup(d),{...inclineWarmup(d),durationMinutes:minutes,notes:'Default '+distance+' mile; choose 0.25, 0.5 or 1 mile. Easy 2.5–3.2 mph, 3–6% incline as tolerated. Bike if knee irritated. For a full mile skip optional finisher or shorten other cardio.',distanceOptions:[0.25,0.5,1],defaultDistance:distance,metrics:['time','speed','incline','distance']},...(heavy?[{...s(d,'specific-warmup','Exercise-Specific Warm-Up Sets',1,'1–3 progressively heavier sets',0,'Light Weights','Warm-up','Rehearse first major lift.',[],'warmup'),durationMinutes:5}]:[])];
  const finish=(d,minutes)=>({...cardio(d,'conditioning','Bike or Incline Walk',minutes,'Optional; skip first if time is short or after a full-mile warm-up.'),required:false});
  const cool=(d,items)=>items.map(([id,title,reps])=>mob(d,id,title,1,reps));
  const mon=[
    lift('mon','machine-chest-press','Hammer Strength Chest Press',3,'8-12',120,'Machine','Strength','',['Machine Chest Press']),
    lift('mon','incline-dumbbell-press','Incline Dumbbell Press',3,'8-12',120,'Dumbbells'),
    lift('mon','machine-shoulder-press','Machine Shoulder Press',2,'8-12',90),
    lift('mon','cable-lateral-raise','Cable Lateral Raise',3,'12-20',60,'Cable'),
    lift('mon','rope-triceps-pushdown','Rope Triceps Pressdown',3,'10-15',60,'Cable','Triceps'),
    lift('mon','overhead-cable-triceps-extension','Overhead Cable Triceps Extension',2,'10-15',60,'Cable','Triceps'),
    lift('mon','cable-crunch','Cable Crunch',3,'10-15',60,'Cable','Core')];
  const tue=[
    lift('tue','leg-press','Leg Press',3,'10-15',120,'Machine','Strength',knee+' Substitute glute bridge or skip if painful.'),
    lift('tue','dumbbell-romanian-deadlift','Dumbbell Romanian Deadlift',3,'8-12',90,'Dumbbells'),
    lift('tue','seated-hamstring-curl','Seated Hamstring Curl',3,'10-15',75,'Machine','Strength',knee,['Lying Leg Curl']),
    lift('tue','hip-thrust','Smith Machine Hip Thrust',2,'10-12',90,'Smith Machine','Strength',knee,['Glute Bridge']),
    lift('tue','low-step-up','Low Supported Step-Up',2,'8-10/side',60,'Low Step','Strength','Start bodyweight, low platform, supported, slow descent. '+knee,['Terminal Knee Extension','Supported Single-Leg Balance']),
    lift('tue','machine-calf-raise','Standing or Machine Calf Raise',3,'12-20',60),
    lift('tue','pallof-press','Pallof Press',2,'10-12/side',45,'Cable','Core'),
    lift('tue','dead-bug','Dead Bug',2,'8-10/side',45,'Bodyweight','Core')];
  const wed=[
    lift('wed','lat-pulldown','Lat Pulldown',3,'8-12',120),
    lift('wed','chest-supported-row','Hammer Strength Chest-Supported Row',3,'8-12',90,'Machine','Strength','',['Chest-Supported Row']),
    lift('wed','seated-cable-row','Seated Cable Row',2,'10-12',75,'Cable'),
    lift('wed','face-pull','Cable Face Pull',2,'12-20',60,'Cable'),
    lift('wed','bayesian-cable-curl','Bayesian Cable Curl',3,'10-15/side',60,'Cable','Biceps','Keep upper arm slightly behind torso.',['Incline Dumbbell Curl']),
    lift('wed','preacher-curl','Preacher Curl',2,'10-12',60,'Machine / EZ Bar','Biceps'),
    lift('wed','rope-hammer-curl','Rope Hammer Curl',2,'10-15',60,'Cable','Biceps'),
    lift('wed','reverse-crunch','Reverse Crunch',2,'12-15',45,'Bodyweight','Core')];
  const mobility=[
    ['90-90-hip-rotations','90/90 Hip Rotations',2,'8/side'],['hip-flexor-stretch','Hip Flexor Stretch',2,'45 sec/side'],['active-hamstring-stretch','Active Hamstring Stretch',2,'10/side'],['figure-four-glute-stretch','Figure-4 Glute Stretch',2,'45 sec/side'],['adductor-rock-back','Adductor Rock-Back',2,'8-10/side'],['knee-to-wall-ankle-rocks','Knee-to-Wall Ankle Rocks',2,'10/side'],['thoracic-open-books','Thoracic Open Books',2,'8/side'],['wall-slides','Wall Slides',2,'10'],['cat-cow','Cat-Cow',1,'10']].map(x=>mob('thu',...x));
  const fri=[
    lift('fri','incline-chest-press-machine','Incline Machine Chest Press',3,'8-12',120),
    lift('fri','lat-pulldown','Assisted Pull-Up or Lat Pulldown',3,'8-12',90,'Machine','Strength','',['Lat Pulldown']),
    lift('fri','cable-chest-fly','Cable Chest Fly',2,'12-15',60,'Cable'),
    lift('fri','lateral-raise','Dumbbell or Cable Lateral Raise',2,'12-20',60,'Dumbbells / Cable'),
    lift('fri','reverse-pec-deck','Reverse Pec Deck',2,'12-15',60),
    lift('fri','preacher-curl','Preacher Curl',2,'8-12',60,'Machine / EZ Bar','Biceps'),
    lift('fri','hammer-curl','Dumbbell Hammer Curl',2,'10-15',60,'Dumbbells','Biceps'),
    lift('fri','machine-dip','Machine Dip or Close-Grip Press',3,'8-12',90,'Machine','Triceps','Use shoulder-tolerated range.',['Close-Grip Press']),
    lift('fri','leg-press','Light Leg Press',2,'12-15',90,'Machine','Light lower',knee+' Keep 3 RIR.'),
    lift('fri','seated-hamstring-curl','Hamstring Curl',2,'12-15',60,'Machine','Light lower',knee+' Keep 3 RIR.')];
  function phase(day,id,title,startTime,endTime,activities){return {id:'wls-'+day+'-'+id,title,startTime,endTime,activities};}
  function mission(day,name,blocks,required=true){const d=day.slice(0,3).toLowerCase();return {id:'wls-mission-'+day.toLowerCase(),weekday:day,name,startTime:required?'04:30':null,endTime:required?'06:00':null,showClockTimes:false,required,location:'Gold’s Gym',locationType:'gym',focus:[name],pillars:['strength','core','mobility','cardio'],goalIds:['goal-weight-loss','goal-biceps','goal-core','goal-mobility'],description:'Maintain 195–200 lb while improving muscle definition, chest, arms, core and mobility.',progressTarget:progression,safetyNote:knee,phases:blocks.map(([id,title,activities])=>phase(d,id,title,'04:30','06:00',required?activities:activities.map(a=>({...a,required:false})) ))};}
  const breathing=d=>({...mob(d,'breathing','Relaxed Diaphragmatic Breathing',1,'3 min'),type:'cooldown',durationMinutes:3});
  const missions={
    Monday:mission('Monday','Push + Triceps + Abs',[
      ['warmup','Stretch + Incline Warm-Up',warm('mon',0.5,10)],['strength','Push + Core',mon],['mobility','Cooldown',cool('mon',[['chest-stretch','Doorway Chest Stretch','30 sec/side'],['triceps-stretch','Overhead Triceps Stretch','30 sec/side'],['wall-slides','Wall Slides','10'],['thoracic-rotations','Thoracic Rotations','8/side']])],['conditioning','Optional Conditioning',[finish('mon',8)]]]),
    Tuesday:mission('Tuesday','Lower Body + Knee Stability + Core',[
      ['warmup','Stretch + Incline Warm-Up',[...warm('tue',0.25,6,false).slice(0,1),...['Glute Bridge','Hip Hinge','Ankle Rocks'].map((t,i)=>s('tue','lower-warmup-'+i,t,1,'10',0,'Bodyweight','Warm-up',knee,[],'warmup')),...warm('tue',0.25,6).slice(1)]],['strength','Lower Body + Core',tue],['mobility','Lower-Body Cooldown',cool('tue',[['hip-flexor-stretch','Standing Hip Flexor Stretch','45 sec/side'],['hamstring-stretch','Hamstring Stretch','45 sec/side'],['figure-four-glute-stretch','Figure-4 Glute Stretch','45 sec/side'],['calf-stretch','Standing Calf Stretch','30 sec/side']])],['conditioning','Optional Bike',[{...finish('tue',5),title:'Stationary Bike'}]]]),
    Wednesday:mission('Wednesday','Pull + Biceps + Abs',[
      ['warmup','Stretch + Incline Warm-Up',warm('wed',0.5,10)],['strength','Pull + Core',wed],['mobility','Cooldown',cool('wed',[['lat-stretch','Lat Stretch','45 sec/side'],['biceps-stretch','Standing Biceps Stretch','30 sec/side'],['thoracic-open-books','Thoracic Open Books','8/side']])],['conditioning','Optional Conditioning',[finish('wed',10)]]]),
    Thursday:mission('Thursday','Mobility + Conditioning + Functional Core',[
      ['warmup','Stretch + Incline Warm-Up',warm('thu',1,20,false)],['conditioning','Steady Conditioning',[cardio('thu','steady-bike','Stationary or Recumbent Bike',15,'Conversational pace RPE 4–6; shorten if mobility needs more time.')]],['mobility','Full-Body Mobility',mobility],['core','Core Stability',[lift('thu','side-plank','Side Plank',2,'30-45 sec/side',45,'Bodyweight','Core'),lift('thu','bird-dog','Bird Dog',2,'10/side',45,'Bodyweight','Core'),lift('thu','suitcase-carry','Suitcase Carry',2,'30-45 sec/side',45,'Dumbbells','Core')]],['finish','Cooldown',[breathing('thu')]]]),
    Friday:mission('Friday','Upper Body + Arms + Light Lower',[
      ['warmup','Stretch + Incline Warm-Up',warm('fri',0.5,10)],['strength','Upper + Arms + Light Lower',fri],['mobility','Cooldown',cool('fri',[['chest-stretch','Doorway Chest Stretch','30 sec/side'],['hamstring-stretch','Hamstring Stretch','30 sec/side'],['hip-flexor-stretch','Hip Flexor Stretch','30 sec/side']])],['conditioning','Optional Conditioning',[finish('fri',5)]]]),
    Saturday:mission('Saturday','Optional Accessory Strength + Conditioning',[
      ['warmup','Stretch + Incline Warm-Up',warm('sat',0.5,10,false)],['strength','Optional Accessories',[lift('sat','dumbbell-curl','Light Dumbbell Curl',2,'12-15',60,'Dumbbells','Biceps','Keep 3–4 RIR; skip if arms sore.'),lift('sat','rope-triceps-pushdown','Rope Triceps Pressdown',2,'12-15',60,'Cable','Triceps','Keep 3–4 RIR; skip if arms sore.'),lift('sat','farmers-carry','Farmer’s Carry',3,'30-45 sec',60,'Dumbbells'),lift('sat','machine-calf-raise','Standing Calf Raise',2,'15-20',45)]],['conditioning','Easy Bike',[cardio('sat','conditioning','Stationary Bike',10,'Easy pace.')]],['mobility','Stretch',[{...mob('sat','full-body-stretch','Full-Body Stretch',1,'5 min'),type:'cooldown',durationMinutes:5}]]],false),
    Sunday:mission('Sunday','Optional Core + Flexibility + Mobility',[
      ['warmup','Stretch + Incline Warm-Up',warm('sun',0.5,10,false)],['core','Easy Core',[lift('sun','dead-bug','Dead Bug',2,'10/side',30,'Bodyweight','Core'),lift('sun','bird-dog','Bird Dog',2,'10/side',30,'Bodyweight','Core'),lift('sun','side-plank','Side Plank',2,'30 sec/side',30,'Bodyweight','Core'),lift('sun','pallof-press','Pallof Press',2,'10/side',30,'Cable','Core')]],['mobility','Mobility Circuit', [['90-90-hip-rotations','90/90 Hip Rotations',2,'8/side'],['hip-flexor-stretch','Hip Flexor Stretch',2,'30 sec/side'],['hamstring-stretch','Hamstring Stretch',2,'30 sec/side'],['figure-four-glute-stretch','Figure-4 Glute Stretch',2,'30 sec/side'],['thoracic-open-books','Thoracic Open Books',1,'10/side'],['knee-to-wall-ankle-rocks','Knee-to-Wall Ankle Rocks',1,'10/side'],['butterfly-stretch','Seated Butterfly Stretch',1,'60 sec']].map(x=>mob('sun',...x))],['finish','Cooldown',[breathing('sun')]]],false)
  };
  const PROGRAM = {id:PROGRAM_ID,name:'Body Recomposition + Strength & Mobility',type:'ongoing',ongoing:true,reviewIntervalWeeks:6,requiredWeekdays:weekdays,missions,goals:[{id:'goal-weight-loss',name:'Maintain 195–200 lb while improving body composition'},{id:'goal-biceps',name:'Chest, biceps and triceps development'},{id:'goal-core',name:'Core strength'},{id:'goal-mobility',name:'Full-body flexibility and mobility'}]};

  // One-day recovery plan. Keep the recurring six-week cycle unchanged.
  const RECOVERY_DATE = '2026-12-29';
  function getRecoveryMission(week) {
    const day='tue';
    const safe=' Keep effort easy and movement pain-free; stop rather than push through increasing tightness or pain.';
    const recoveryCardio=(id,title,equipment,notes)=>({
      ...cardio(day,id,title,5,notes), equipment, notes:notes+safe,
      substitutions:[], metrics:['time','speed','distance']
    });
    const recoveryLift=(id,title,sets,reps,equipment,notes,rest=60)=>({
      ...lift(day,id,title,sets,reps,rest,equipment,'Strength',notes+safe),
      targetRir:{default:'4-5'}
    });
    const stretch=(id,title,hold,notes)=>({
      ...mob(day,id,title,2,hold), notes:notes+safe, durationMinutes:2.5
    });
    const value=mission('Tuesday','Lower Body + Knee Recovery & Mobility',[
      ['warmup','Easy Warm-Up (10 min)',[
        recoveryCardio('recovery-flat-walk','Flat Treadmill Walk','Treadmill','Walk easily at 0% incline for 5 minutes.'),
        recoveryCardio('recovery-bike','Stationary Bike','Stationary Bike','5 minutes at low resistance; skip if uncomfortable.')
      ]],
      ['strength','Light Lower-Body Strength',[
        recoveryLift('seated-hamstring-curl','Seated Hamstring Curl',3,'12','Machine','Light resistance, slow controlled movement.'),
        recoveryLift('dumbbell-romanian-deadlift','Dumbbell Romanian Deadlift',3,'12','Dumbbells','Light dumbbells; hinge at hips with a soft knee bend.'),
        recoveryLift('hip-abduction-machine','Hip Abduction Machine',2,'15','Machine','Use light resistance.'),
        recoveryLift('glute-bridge','Glute Bridge',3,'12','Bodyweight','Pause 2 seconds at the top; no added load.',45),
        recoveryLift('machine-calf-raise','Standing Calf Raise',2,'15','Bodyweight','Hold support; bodyweight only, skip if uncomfortable.',45)
      ]],
      ['stability','Knee Stability',[
        recoveryLift('recovery-straight-leg-raise','Straight-Leg Raise',2,'10/side','Bodyweight','Lie on your back, bend the other leg, tighten the thigh and raise the straight leg gently; hold 3 seconds.',30),
        recoveryLift('recovery-quad-set','Quadriceps Set',2,'10/side','Bodyweight','Place a rolled towel under the knee; gently tighten thigh and press down for 5 seconds.',30)
      ]],
      ['mobility','Gentle Stretching & Mobility',[
        stretch('recovery-quad-stretch','Side-Lying Quadriceps Stretch','20 sec/side','Lie on your side; gently bring heel toward buttocks only as far as comfortable.'),
        stretch('hamstring-stretch','Hamstring Stretch','30 sec/side','Sit with heel on floor, hinge gently at hips.'),
        stretch('calf-stretch','Standing Calf Stretch','30 sec/side','Hands on wall, rear heel down and leg comfortably straight.'),
        stretch('recovery-shin-stretch','Seated Shin Stretch','20 sec/side','Sit and gently point toes away from shin; no forced range.')
      ]]
    ]);
    value.programId=PROGRAM_ID;
    value.programWeek=Math.max(1,parseInt(week,10)||1);
    value.cycleWeek=(value.programWeek-1)%6+1;
    value.variation='Recovery';
    value.description='One-time recovery workout for December 29. Allow approximately 50–60 minutes; keep loads light and prioritize mobility.';
    value.progressTarget='Recovery session only: no weight increases, hard sets or forced range. Rest as needed.';
    value.safetyNote='Avoid heavy leg press, squats, weighted knee extensions, lunges, stairs and steep incline. Stop any exercise that causes pain, swelling, locking or instability; seek clinical assessment if symptoms persist or worsen.';
    value.phases.forEach(p=>p.activities.forEach(a=>{a.durationMinutes=activityBudgetMinutes(a);}));
    return value;
  }
  function getMission(day,week=1,localDate=null) {
    if (day==='Tuesday' && localDate===RECOVERY_DATE) return getRecoveryMission(week);
    if (!missions[day]) return null;
    const value = JSON.parse(JSON.stringify(missions[day]));
    value.programId=PROGRAM_ID; value.programWeek=Math.max(1,parseInt(week,10)||1); value.cycleWeek=(value.programWeek-1)%6+1; value.variation='Standard';
    value.phases.forEach(p => p.activities.forEach(a => {
      if (a.type !== 'strength') return;
      if (value.cycleWeek===6) { a.sets=Math.max(1,Math.round(a.sets*2/3)); a.targetRir={default:'3-4'}; a.notes+=' Deload/review: reduce load approximately 10-15% where appropriate; review knee tolerance, recovery and progress before repeating.'; }
      else if (day!=='Thursday' && day!=='Saturday' && day!=='Sunday' && a.category!=='Light lower' && a.category!=='Core') a.targetRir=value.cycleWeek<=2?{default:'2-3'}:value.cycleWeek<=4?{default:2,final:'1-2'}:{default:'1-2'};
      if(day==='Saturday'||day==='Sunday') a.targetRir={default:'3-4'};
      if(a.category==='Light lower') a.targetRir={default:'3'};
      a.notes+=` ${progression}`;
    }));
    if (value.cycleWeek===6) value.phases.forEach(p => p.activities.filter(a => a.category==='Cardio').forEach(a => { a.notes+=' Deload: keep effort easy/moderate.'; }));
    value.phases.forEach(p => p.activities.forEach(a => { a.durationMinutes = activityBudgetMinutes(a); }));
    return value;
  }
  function toLegacyWorkout(day,week=1,localDate=null) {
    const m=getMission(day,week,localDate); if(!m)return [];
    return m.phases.flatMap(p=>p.activities.map(a=>({id:a.id,activityId:a.id,exerciseId:a.exerciseId,activityType:a.type,phaseId:p.id,phase:p.id.endsWith('-warmup')?'Pre-Workout Stretch':'Main Workout',exercise:a.title,sets:String(a.sets||1),reps:a.distanceOptions? '0.25 / 0.5 / 1 mile (default '+a.defaultDistance+' mi)':a.reps||`${a.durationMinutes} min`,rest:a.restSeconds||0,tempo:a.tempo||'Steady',notes:a.notes+((a.substitutions||[]).length?' SUB: '+a.substitutions.join(' or '):''),equipment:a.equipment,category:a.category,targetRir:a.targetRir||null,required:a.required!==false,budgetMinutes:a.durationMinutes})));
  }
  return {PROGRAM_ID,REVIEW_INTERVAL_WEEKS,PROGRAM,RECOVERY_DATE,getMission,toLegacyWorkout};
});
