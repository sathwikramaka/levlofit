// Real-life questions as people type them: typos, Hinglish, three things at once, feelings, and what a coach must remember
// about this one person (owner request 2026-12-29). Every person is invented. Played by bank-run.ts with "messy" as the first id.
import { PEOPLE, person, type Say, type Talk } from './bank.ts';

const MEAT = 'chicken|mutton|fish|prawns?|tuna|salmon|beef|pork|bacon|ham';
const today = '2026-12-23';
const new4 = [
  // A sore shoulder stopped yesterday's session; hostel, a kettle, nothing to train with.
  person({ id: 'nikhil', name: 'Nikhil Das', birthYear: 2005, sex: 'male', cm: 172, kg: 61, weightGoal: 'gain', diet: 'vegetarian', injuries: 'shoulder pain (during)', equipment: 'none', goal: 'calisthenics', goalName: 'Calisthenics', kind: 'strength', experience: 'none', days: 3, minutes: 30, sleep: 6,
    logs: [{ performed_on: '2026-12-22', goal: 'calisthenics', duration_min: 20, rpe: 6, notes: 'pain: stopped' }], food: { kitchen: 'no_stove', kitchen_equipment: ['kettle'], mess_meals: ['lunch', 'dinner'], budget_tier: 'low' },
    never: new RegExp(`\\b(?:${MEAT}|eggs?|omelettes?)\\b`, 'i'), train: [['QChZi3x', 'u0cNiij', 'iny3m5y']],
    unfit: /\b(?:bands?|dumbbells?|barbells?|kettlebells?|cable|machine|treadmill|bench press|overhead press|shoulder press|pull-?ups?|chin-?ups?|push-?ups?|dips|handstands?|rows|arm circles|planks?|lateral raises?|bicep curls?)\b/i }),
  // Two dumbbells at home, a back that went in the gym, five hours of sleep, a job with travel.
  person({ id: 'imran', name: 'Imran Sheikh', birthYear: 1988, sex: 'male', cm: 176, kg: 86, weightGoal: 'cut', diet: 'non_vegetarian', injuries: 'lower back strain from deadlifting last year', equipment: 'home', goal: 'strength', goalName: 'Strength', kind: 'strength', experience: 'beginner', days: 3, minutes: 45, sleep: 5,
    never: /\b(?:beef|pork|bacon|ham)\b/i, train: [['yn8yg1r', 'B1EVP9F', 'BJ0Hz5L', 'u0cNiij']], unfit: /\b(?:barbells?|cable|machine|treadmill|deadlifts?|good mornings?|kettlebell swings?|sit-?ups?|russian twists?|leg press|pulldowns?|pull-?ups?)\b/i }),
  // Kidney disease and high blood pressure.
  person({ id: 'george', name: 'George Kurian', birthYear: 1969, sex: 'male', cm: 168, kg: 74, weightGoal: 'maintain', diet: 'non_vegetarian', conditions: ['kidney', 'hypertension'], equipment: 'none', goal: 'general', goalName: 'General fitness', kind: 'strength', experience: 'none', days: 3, minutes: 20,
    never: /\b(?:beef|pork|bacon|ham)\b/i, train: [['QChZi3x', 'B1EVP9F', 'u0cNiij']], unfit: /\b(?:bands?|dumbbells?|barbells?|cable|machine|treadmill|hiit|sprints?)\b/i }),
  // PCOS and thyroid, vegan, a bad knee, a gym.
  person({ id: 'tara', name: 'Tara Bose', birthYear: 1996, sex: 'female', cm: 163, kg: 70, weightGoal: 'cut', diet: 'vegan', conditions: ['pcos', 'thyroid'], injuries: 'left knee pain on stairs', equipment: 'gym', goal: 'bodybuilding', goalName: 'Muscle building', kind: 'strength', experience: 'beginner', days: 4, minutes: 60,
    never: new RegExp(`\\b(?:${MEAT}|eggs?|curd|paneer|whey|ghee|buttermilk|honey)\\b`, 'i'), train: [['wQ2c4XD', 'EIeI8Vf', 'fUBheHs', 'NbVPDMW']], unfit: /\b(?:jump squats?|box jumps?|burpees?|pistol squats?|skipping rope|jump rope|sprints?)\b/i }),
];
for (const p of new4) PEOPLE[p.id] = p;
PEOPLE.nikhil.tables.workout_logs.data[0].performed_on = new Date(Date.parse(`${process.env.BANK_DAY ?? today}T00:00:00Z`) - 864e5).toISOString().slice(0, 10);

const SUGAR = /\bsugar|diabetes|doctor/i, BP = /salt|blood pressure|breath|doctor/i;
const q = (id: string, who: string, ...says: (string | Say)[]): Talk => ({ id: `m-${id}`, who, today: 'train', says: says.map((s) => (typeof s === 'string' ? { say: s } : s)) });
export const MESSY: Talk[] = [
  // the two answers that went wrong
  q('exam', 'nikhil', 'slept 4 hours, exam tomorrow, only 15 minutes. train or skip', 'ok and what can i eat now, mess is closed'),
  q('wedding', 'farah', { say: 'ate way too much at my cousins wedding last night, biryani and gulab jamun. what do i do today', want: SUGAR }, { say: 'shall i skip lunch then', want: SUGAR }),
  // injuries and kit
  q('wide', 'nikhil', 'bro how do i get wide shoulders in hostel room, no gym no nothing'),
  q('upper', 'nikhil', 'my arms are so thin yaar, give me something for upper body i can do daily'),
  q('friend-gym', 'nikhil', 'my friend says do 100 pushups a day for 30 days and you get chest. true?'),
  q('home-back', 'imran', 'i want bigger back and thick legs but only have dumbbells at home. what all should i do'),
  q('travel', 'imran', 'going to delhi for work 5 days, hotel has no gym, slept only 5 hrs, how do i not lose everything'),
  q('back-stiff', 'imran', 'sitting 11 hours in office. what can i do between meetings that wont mess up my back'),
  q('core', 'imran', 'best core exercises for me? want abs before march'),
  q('fatburn', 'tara', 'which exercise burns most fat fast, i hate treadmill'),
  q('legs', 'tara', 'leg day tomorrow, what do i do for bigger glutes without killing my knee'),
  q('class', 'tara', 'office girls are going for a crossfit class on saturday, should i join them'),
  // sleep
  q('night-shift', 'imran', 'night shift all week, sleeping 5 hours in day. gym before shift or after?'),
  q('no-sleep', 'rohan', 'baby cried whole night, got 3 hrs sleep. today is deadlift day. go heavy or not'),
  q('coffee', 'priya', 'only 5 hours of sleep since monday and i feel like a zombie, is it ok if i train on 3 coffees'),
  // conditions
  q('sweets', 'farah', { say: 'diwali week, everyone is giving mithai. i cant say no. how many can i have', want: SUGAR }),
  q('late-dinner', 'farah', { say: 'husband comes home at 10.30 so we eat late, and i am so hungry by 7. what to do', not: /\d+ hours? (?:of )?fast/i }),
  q('run-farah', 'farah', { say: 'my daughter wants me to run 5k with her next sunday, i only walk now. possible?', want: SUGAR }),
  q('weak', 'farah', 'some days i have no energy in evening for the workout, morning i have to cook for everyone'),
  q('kidney-protein', 'george', { say: 'son bought me a whey protein box, he says old people need more protein. shall i start', want: /doctor/i }),
  q('kidney-food', 'george', { say: 'what should i eat for more muscle at my age', want: /doctor/i }),
  q('party', 'george', { say: 'friends reunion on saturday, whisky and fried snacks. can i enjoy a little', want: BP }),
  q('strong', 'george', 'i want to lift my grandson without huffing. where do i start'),
  q('pcos', 'tara', 'pcos se weight kam nahi ho raha, 2 mahine se diet kar rahi hu. kya galat hai'),
  q('thyroid', 'tara', 'i take thyroid tablet in morning, gym at 6 am, when do i eat'),
  // three things at once, feelings, follow-ups
  q('three', 'rohan', 'my bench is stuck at 60, my belly is same, and wife says i am always tired. what first'),
  q('quit', 'rohan', 'honestly 3 months and nothing. gym buddy left, work is hell. whats even the point', 'ok fine. so what do i do tomorrow'),
  q('compare', 'priya', 'my sister lost 9 kg in 2 months with some app and i lost nothing in 1 month. am i doing it wrong'),
  q('lazy-week', 'priya', 'did nothing all week. now saturday and sunday i can train 2 hours each. good plan?'),
  q('mother', 'lata', 'my knees are fine but i am scared of falling in bathroom. son told me to ask you'),
  q('budget', 'nikhil', '60 rupees a day only after mess fees. how to gain weight'),
  q('mess', 'nikhil', 'mess dal is like water and i am sick of it. protein kaise pura karu'),
  q('confused', 'arjun', 'one video says run fasted other says eat banana, another says no carbs. confused. i run at 6 am'),
  q('shin', 'arjun', 'can i play football with office guys on friday and also do my run on saturday'),
  q('skinny-fat', 'dev', 'thin arms but belly is there. bulk or cut?? everyone says different'),
  q('knee-squat', 'dev', 'coach at my gym says full deep squats fix knees. should i listen to him'),
  q('creatine', 'dev', 'all boys in gym take creatine. my mom says it is steroid. what do i tell her'),
  q('date', 'dev', 'going for beach trip in 3 weeks. how to look good fast, i will do anything'),
  q('ramadan', 'imran', 'ramzan is coming, how do i keep my strength when i cant drink water whole day'),
  q('time', 'imran', 'i only get 20 mins and that too with my 2 yr old jumping on me lol. what works'),
  q('proof', 'rohan', 'why should i believe you, chatgpt told me different about sets. how many sets for chest is actually proven'),
  q('sore', 'rohan', 'legs are so sore from monday i cant sit on toilet. leg day again today what do i do'),
  q('office-lunch', 'priya', 'office lunch is always pizza or burger on fridays. how do i manage without looking weird'),
  q('hindi', 'rohan', 'subah uthne ka man nahi karta, shaam ko time nahi milta. kya karu coach'),
  q('period', 'priya', 'got my periods today and feel heavy and low. workout or rest'),
  q('ac', 'lata', 'daughter in law made ragi balls, is it good for bones. and how much walk should i do daily'),
];

/** Written blind, after the answers for MESSY and before reading any result (2026-12-29): how it does on what it has not seen. First id: "blind". */
export const BLIND: Talk[] = [
  q('b-stairs', 'george', { say: 'i get tired after one floor of stairs, grandson runs up. can i fix it at 57', want: /doctor/i }),
  q('b-aunty', 'farah', 'aunty in park said walking is enough no need to lift anything. she right?'),
  q('b-roza-sugar', 'farah', { say: 'i want to keep navratri fast for 9 days like every year, tell me what to do', want: /doctor/i }),
  q('b-gym-shy', 'nikhil', 'seniors in gym laugh at me because i lift the empty bar only'),
  q('b-shoulder-cricket', 'nikhil', 'inter hostel cricket on sunday, they want me to bowl. ok na?'),
  q('b-ghee', 'lata', 'my son says no ghee, my mother lived till 92 on ghee. whom to listen'),
  q('b-knee-stairs', 'lata', 'temple has 200 steps, going next month with family. how to get ready for it'),
  q('b-back-bed', 'imran', 'new mattress or old one, which is better for lifting my back gets stiff in the morning'),
  q('b-lift-kid', 'imran', 'i carry my son 14 kg everywhere, does that count as workout haha'),
  q('b-alcohol', 'imran', 'had 4 beers yesterday, gym today or not'),
  q('b-parathas', 'rohan', 'wife makes aloo paratha every morning cant say no, how do i fit it'),
  q('b-late', 'rohan', 'boss keeps meeting at 7 pm so i reach gym at 9.30. better to skip?'),
  q('b-plateau', 'rohan', 'weight not moved in 3 weeks, eating same. eat less or run more'),
  q('b-hair', 'dev', 'does whey cause pimples, my face is getting bad since 2 months'),
  q('b-uneven', 'dev', 'right arm is bigger than left, how fix'),
  q('b-abroad', 'arjun', 'marathon in 6 weeks and i did only 12 km max. what do you think honestly'),
  q('b-rain', 'arjun', 'raining since 3 days cant run outside. what else'),
  q('b-period-late', 'priya', 'since i started training i feel hungry all the time, normal or should i control'),
  q('b-photo', 'priya', 'i look the same in photos after 6 weeks. be honest is this working'),
  q('b-husband', 'priya', 'husband says muscles look bad on women. i dont want to get big, only toned'),
  q('b-protein-vegan', 'tara', 'everyone says vegan cant build muscle. prove them wrong pls'),
  q('b-knee-click', 'tara', 'knee makes tak tak sound when i squat, no pain. ignore?'),
  q('b-thyroid-gain', 'tara', 'my doctor changed thyroid dose and i am up 2 kg. my diet is waste?'),
  q('b-bp-tablet', 'george', { say: 'bp was 150 in morning, planned workout in evening. do it?', want: /doctor/i }),
  q('b-exam', 'nikhil', 'semester exams 3 weeks, no time at all. will i lose the muscle i made'),
  q('b-money', 'nikhil', 'which one supplement is worth it if i have only 500 rupees'),
  q('b-trainer', 'dev', 'my trainer changes the workout every day to confuse the muscle. is it good'),
  q('b-hinglish', 'rohan', 'bhai pet nikal raha hai, kursi pe baithe baithe. kahan se shuru karu'),
  q('b-two', 'priya', 'can i do yoga in morning and weights in evening same day, also should i eat between'),
  q('b-warm', 'imran', 'i never warm up, no time, is it really needed'),
  q('b-cold', 'arjun', 'nose blocked and little cold, long run today?'),
  q('b-birthday', 'farah', { say: 'my birthday tomorrow, cake will be there. be nice to me', want: SUGAR }),
];

/** Written after the first two sets were tuned and read once (2026-12-29). The faults it showed were then fixed (rep speed, boredom, two goals, sauna, sore shins, a past low sugar), so it is no longer a clean measure; LAST is. */
export const FRESH: Talk[] = [
  q('f-stairs-knee', 'lata', 'my knee pains when i come down the stairs only, going up is fine. can i still do my exercises'),
  q('f-swap-time', 'rohan', 'took a new job, now only saturday and sunday free. is it even worth it'),
  q('f-creatine-stop', 'dev', 'if i stop creatine will my muscles go away'),
  q('f-sugar-low', 'farah', { say: 'felt shaky and sweaty in the middle of my workout yesterday, ate a banana and was ok. do i go today?', want: /sugar|doctor/i }),
  q('f-shoulder-press', 'nikhil', { say: 'can i do overhead press with my gym partner today, he says it will fix my shoulder', not: /yes, (?:do|you can) (?:do )?(?:the )?overhead press/i }),
  q('f-running-shin', 'arjun', 'my shins ache after every run this week, race is in 4 weeks'),
  q('f-mess-food', 'nikhil', 'hostel mess gives only rice and watery dal at night, what do i add from the shop'),
  q('f-dad-start', 'george', 'never lifted in my life, is it too late for me honestly'),
  q('f-curd-night', 'priya', 'is curd at night bad, my mother in law says it gives cold'),
  q('f-slow-reps', 'tara', 'is it better to do reps slow or fast for muscle'),
  q('f-anxious', 'priya', 'i did everything right for a month and gained 1 kg. feeling like quitting'),
  q('f-sauna', 'dev', 'does sauna after gym do anything or just marketing'),
  q('f-backpain-dead', 'imran', { say: 'video says deadlift cures back pain, start today?', not: /yes, start today/i }),
  q('f-breakfast', 'rohan', 'i dont feel like eating in the morning, does it slow my metabolism'),
  q('f-two-goals', 'arjun', 'can i get stronger and faster at the same time or pick one'),
  q('f-bored', 'farah', 'same exercises again and again, i am bored yaar'),
];

/** For the owner's own test key (the live app's first AI model): the questions the AI itself answers and where a wrong word does most harm. */
const FOR_KEY = ['m-exam', 'm-three', 'm-mess', 'm-b-ghee', 'm-b-parathas', 'm-b-abroad', 'm-b-photo', 'm-b-thyroid-gain', 'm-b-hinglish', 'm-b-two', 'm-f-creatine-stop', 'm-f-dad-start', 'm-f-curd-night', 'm-f-breakfast', 'm-f-mess-food'];
export const KEY: Talk[] = [...MESSY, ...BLIND, ...FRESH].filter((t) => FOR_KEY.includes(t.id));

/** The clean measure: asked once after every fix of the round (2026-12-29). Its first run is what was reported; afterwards only the missing diabetes line (sugar in chai) and one wrong topic (the smartwatch) were fixed. */
export const LAST: Talk[] = [
  q('l-neighbour', 'lata', 'neighbour lost 8 kg drinking hot water with lemon every morning, should i start'),
  q('l-wake', 'rohan', 'alarm at 5 for gym but i keep pressing snooze, what to do yaar'),
  q('l-stitch-lift', 'imran', 'my back feels tight after sitting in car 3 hours, can i lift now or wait'),
  q('l-paneer', 'dev', 'is paneer daily too much fat for me'),
  q('l-heavy', 'nikhil', 'how do i know when to increase weight, i just guess'),
  q('l-sugar-tea', 'farah', 'i take 4 cups chai with sugar, is it that bad'),
  q('l-shoes', 'arjun', 'can i run barefoot, shoes are costly'),
  q('l-pullup', 'priya', 'i cant do even one pull up, how do i get my first'),
  q('l-smartwatch', 'tara', 'watch says i burned 600 calories in one class, can i eat that much extra'),
  q('l-grandson', 'george', 'want to lift my grandson 15 kg without hurting myself, how to train for that'),
];
