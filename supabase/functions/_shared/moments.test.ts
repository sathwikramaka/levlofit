import { test } from 'node:test';
import assert from 'node:assert/strict';
import { momentAnswer } from './moments.ts';
import { savedAnswer, type Them } from './no-ai.ts';
import { doctorReply, onlySore, painAsk } from './health.ts';
import { askedPlanChange } from './plan-change.ts';
import { overateAnswer } from './coach-context.ts';

const p = { firstName: 'Dev', session: true, logged: false, health: false, pace: { direction: 'loss', kgPerWeek: [0.3, 0.6] } } as Pick<Them, 'firstName' | 'session' | 'logged' | 'health' | 'pace'>;
const CASES: [RegExp, string[]][] = [
  [/14416/, ['i feel like giving up, nothing is working', 'I want to quit', 'I train alone and it feels lonely']],
  [/we make it small/, ['I have no motivation any more', 'yaar aaj gym jane ka bilkul mann nahi hai', "I don't feel like training today", 'feeling lazy today']],
  [/quiet time/, ['I am scared to go to the gym, people will stare at me', 'I feel shy in the gym']],
  [/very little protein/, ['I look fat in photos, I want to eat only fruits for a week']],
  [/owe nothing/, ['I ate 4 samosas and jalebi today, I feel so bad about myself']],
  [/Nothing is wrong with you/, ['my weight is not moving since 3 weeks, what is wrong with me', 'my weight is stuck for 2 months']],
  [/A new body takes longer/, ['can I get a good body in one month? I have a wedding', 'is it possible to get six pack abs in 1 month']],
  [/when you wake up/, ['I work night shifts, when should I eat and train?']],
  [/Not today/, ['I drank a lot last night, hangover. gym today?']],
  [/20 minutes without stopping\. That is yours now, Dev/, ['I DID IT!! ran 20 minutes without stopping for the first time']],
  [/5 km\. That is yours now/, ['I ran 5 km for the first time today!']],
  [/do not have to love it/, ['honestly I hate running, it is so boring']],
  [/not too old for this/, ['what is the point of all this at my age', 'am I too old to start at 62?']],
  [/That is unkind/, ['my friends make fun of me because I am weak']],
  [/hardest part of the first months[^]*9 weeks/, ['Been training a month and I see no change in the mirror']],
  [/Any amount of movement/, ['is it ok if I just do 10 minutes today', 'I only have 10 minutes today']],
  [/You came back/, ['I did not follow anything for a month, I am ashamed to even open this app']],
  [/did not come by luck/, ['I finally did my first real push up!!', '4 weeks and I did not miss a single session, I am so proud']],
  [/smaller than you think/, ['how do I stay consistent, I always start and stop']],
  [/Deal, Dev/, ['can you be strict with me, I need someone to push me']],
  [/^5 hours is less than most adults need, Dev[^]*7 or more hours/, ['I only sleep 5 hours. Does it matter for my muscles?']],
  [/What a good reason[^]*3 months|What a good reason[^]*Three months/, ['my son is getting married in 3 months, I want to look good in my saree']],
  [/take something off your shoulders/, ['so stressed because of work, my head is full']],
  [/make a small place/, ['two kids and a job, tell me honestly how will I ever find time']],
];
test('a feeling gets a coach, not a task list', () => {
  for (const [want, says] of CASES) for (const s of says) {
    const a = momentAnswer(s, p);
    assert.match(a ?? `nothing for: ${s}`, want);
    assert.doesNotMatch(a!, /[—–]|\bsquats?\b|\blunges?\b|\bburpees?\b/i, s); // where an injury is, is not known here
    for (const [, words] of a!.matchAll(/"(change my [^"]+)"/g)) assert.ok(askedPlanChange(words), words); // opens the app's own card
    assert.doesNotMatch(a!, /I change your plan|I make (?:your|the)/, s);
    assert.match(a!, /\?|\*\*(?:Today|Next|Instead|Then):\*\*|Take a photo now/, s);
  }
});
test('pain, illness, crisis and plain questions are not for these answers', () => {
  for (const s of ["I don't want to live anymore", 'I want to give up on life', 'my knee hurts, I have no motivation', 'I feel depressed and unmotivated', 'I have a fever, gym today?', 'should I give up rice?', 'Should I give up sugar completely?',
    'What should I do in my workout today?', 'How do I run 5 km without stopping?', 'I have no time today. Can I move my session to another day?', 'I have exams for 2 weeks and very little time. What is the least I can do?',
    'My bench has been stuck for 4 weeks. What do I change?', 'I have no time to cook breakfast', 'How much weight can I lose in a month?', 'Is it safe to train alone?', 'My weight went up 1 kg this week even though I ate well. Why?',
    'What is the best time to train?', 'I had paneer and rice today', 'Is 30 minutes a day enough to get fit?', 'How much protein is in 100 g curd?', 'I work at night, is coffee ok?', 'I did 3 sets of push-ups', 'Should I rest 5 minutes between sets today?', 'I have 10 minutes to cook dinner today', 'What is my first exercise today?', 'I did my workout',
    "Should I give up ghee?", "should I give up chai", "I gave up junk food, what now?", "explain time under tension", "does stress affect muscle growth", "Sorry, what is my plan for today?", "sorry I meant the app", "I have been using the same weight for 3 weeks, should I increase it?", "same weight on dumbbell curls for 3 weeks", "Should I drink only water on training days?", "can I have only fruits for breakfast to lose weight", "what if I get bored of running", "is running or cycling better, I find cardio boring", "is creatine worth it at 50?", "push me to a harder plan", "can I build muscle in 4 weeks holiday", "trip in 3 months, how do I keep fit there?", "I sleep 6 hours and nap, is that fine?", "laugh at me if you want but what is a rep?", "is it too late to train at 9 pm", "too late to eat dinner at 10?", "I am not in the mood for paneer", "no motivation to cook", "I had 3 eggs and feel bad in the stomach", "I trained alone today", "I ran out of whey today", "how do I keep consistent protein intake", "what is the point of a deload week", "What should I do in my first session?", "I do not see any change in my plan after editing", 'I slept 4 hours last night, should I train?']) assert.equal(momentAnswer(s, p), null, s);
});
test('it remembers an injury only as they told it', () => {
  const ask = 'do you remember my injury?';
  assert.match(momentAnswer(ask, { ...p, injuries: ['Left knee gets sore after football'] })!, /^Yes\..*[^]*- Left knee gets sore after football/);
  assert.match(momentAnswer(ask, { ...p, injuryNoted: true })!, /not which one/);
  assert.match(momentAnswer(ask, p)!, /no injury saved/);
  assert.equal(momentAnswer('do you remember my injury? it hurts today', p), null);
});
test('on a rest day or with a health condition the step stays small', () => {
  assert.match(momentAnswer('no motivation', { ...p, session: null })!, /10 minute walk/);
  assert.match(momentAnswer('no motivation', { ...p, health: true })!, /what your doctor allows/);
});
test('thanks, trust and not eating after a big day', () => {
  const them = { ...p, newChat: false } as Them;
  assert.match(savedAnswer('thank you, you are helping me a lot', [], them)!, /welcome, Dev/);
  assert.match(savedAnswer('then why should I trust you', [], them)!, /Trust, but check/);
  assert.match(overateAnswer('I ate too much yesterday so I will not eat anything today, ok?', false)!, /No need to make up/);
});
test('a sore joint still goes to the doctor, and the rest of the training is offered', () => {
  assert.match(doctorReply(undefined, false, onlySore('my knee hurts when I squat, what should I do')), /^Please see a doctor[^]*training that spares it/);
  const knee = onlySore('my knee hurts when I squat')!;
  for (const s of ['give me training that spares my knee', 'a workout without loading my knee please']) assert.equal(painAsk(s, knee), 'train', s);
  for (const s of ['should I stretch my knee', 'can I squat', 'which exercises for my knee pain']) assert.equal(painAsk(s, knee), 'part', s);
  assert.equal(momentAnswer('my weight is stuck for 2 months', { ...p, pace: null }), null); // holding is what that plan is for
  assert.doesNotMatch(momentAnswer('I want to eat only salad for a week to lose weight', p)!, /photo/);
  assert.equal(onlySore('my knee is swollen and I cannot walk'), null);
});

test('a weekend that always goes wrong gets a plan, never a payback', () => {
  for (const q of ['Weekend is coming and I always overeat', 'I always overeat on weekends', 'How do I stop overeating on Sundays?', 'every weekend I ruin my diet']) {
    const r = momentAnswer(q, p);
    assert.match(r ?? '', /one meal you look forward to[^]*No skipping[^]*Which meal/, q);
  }
  for (const q of ['Can I train on weekends?', 'I binge eat every weekend', 'What should I eat on Sunday?', 'I overeat at the weekend and then vomit']) assert.equal(momentAnswer(q, p), null, q);
});
