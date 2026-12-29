import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT_EMAIL } from "@/components/contact";
import { LegalPage, type LegalSection } from "@/components/legal";

export const metadata: Metadata = { title: "Privacy policy", description: "What Levlofit collects, why, who processes it, and how to delete it." };

const sections: LegalSection[] = [
  {
    id: "summary",
    title: "The short version",
    body: (
      <ul>
        <li>We collect what is needed to build and explain your plan, and nothing for advertising.</li>
        <li>We do not sell your data, show ads or use tracking cookies.</li>
        <li>You can delete your account from the app at any time.</li>
      </ul>
    ),
  },
  {
    id: "collect",
    title: "What we collect",
    body: (
      <>
        <p>
          <strong>Account:</strong> your email address and the name you give when you sign up (Google fills it in if you sign in with Google).
        </p>
        <p>
          <strong>Your answers:</strong> year of birth, sex, height, weight, optional waist, body type, fitness goals and experience, training days and time, daily
          activity, optional sleep hours, equipment (including items you add yourself), your weight goal, diet type, allergies and intolerances, other foods you exclude,
          your food budget, your water target, whether you are open to supplements, and any supplements you add.
        </p>
        <p>
          <strong>Health check:</strong> what you tell us about a heart condition, chest pain, fainting or dizziness, pregnancy or another condition that limits exercise, conditions that change what you should eat (such as kidney disease or PCOS), and any
          injury you describe. We use this only to keep your plan safe, for example by asking you to see a doctor first.
        </p>
        <p>
          <strong>Your plans:</strong> every plan the app builds for you, each with a copy of the answers it used (including any injury you described). The app
          shows the latest; all are kept until you delete your account.
        </p>
        <p>
          <strong>What you log in the app:</strong> your workouts and the sets you record (reps and weight lifted), your body weight and body measurements, the
          water and habits you track, your level in each goal, your reminder settings (including the names you give your own reminders), the foods and weights you log in the food diary and the recipes you save, and, if you answer after a session, how hard it felt and whether pain
          stopped you, and your optional daily check-in (training, food plan, energy, sleep, soreness and a note; it is never sent to the AI provider).
        </p>
        <p>
          <strong>Photos:</strong> progress photos you add, and your profile picture if you upload your own instead of choosing a built-in one. They are kept in
          private storage that only your account can open.
        </p>
        <p>
          <strong>Levlofit AI:</strong> your chats, a short running summary of each long chat&rsquo;s older messages (deleted with that chat), the facts you
          confirm in Levlofit AI&rsquo;s Memory so it can remember you, and its suggestions waiting for your OK. Levlofit AI keeps a fact only if you confirm
          it, and you can edit or delete each one in the app. When Levlofit AI offers to swap a move, make a session lighter or move a session to another day,
          the offer and, if you confirm it, the change are stored with the day and the moves involved. A meal it offers to log is only saved to your food
          diary when you tap Log it.
        </p>
        <p>
          <strong>Coach check-ins:</strong> now and then the coach asks a few short questions, for example why your goal matters to you and what helps on a bad day, which foods you like or, once a week, how hungry, tired or stressed you were and what got in the way. Your answers are
          stored with your account; your answers in the talk about why you started, in the weekly and monthly looks back, and about waist and photos are never sent to the AI provider. You can dismiss any of them.
        </p>
        <p>
          <strong>Feedback:</strong> anything you send with Send feedback in the app. Each feedback is emailed to the Levlofit team through Brevo, with your account email so we can reply.
        </p>
        <p>
          <strong>Error reports:</strong> when the app hits an unexpected error while you are signed in, it sends the error message and where in the app&rsquo;s
          code it happened, with the app version and phone type, so we can fix it. Email addresses in them are masked. We keep them for up to 90 days.
        </p>
        <p>
          <strong>Abuse protection:</strong> a short record of when you send chat messages or rebuild your plan (times only, no content), used to limit how
          often these can be done. Feedback is limited by counting the feedback you have sent. Each chat message also carries a random ID so a resent message is
          not saved twice.
        </p>
        <p>
          <strong>Website contact form:</strong> your email, your message, and the campaign tags (UTM) in the link that brought you here, if any.
        </p>
        <p>
          <strong>On this device only:</strong> on the website, your light or dark choice and whether you closed the cookie notice. In the app, your sign-in
          session, light or dark choice, dashboard layout and daily goals, which permission prompts you have seen, downloaded fonts, the reminders scheduled on
          your phone, and a copy of your latest plan, profile answers and recent logs so the app opens without a connection. These stay on the device and are
          never sent to us.
        </p>
        {/* Applies to every Android build since 1.0.13 (owner approval 2026-11-12). Legal review still outstanding. */}
        <p>
          <strong>Steps from Health Connect (Android, only if you connect it):</strong> the app reads your daily step totals for the last 7 days while you look
          at its Today page. They stay on your phone and are not stored on our servers. If you switch on sharing, those totals are sent with your coach
          messages about steps or walking, as described below. Disconnect on Today, or remove access in Health Connect, at any time.
        </p>
        <p>
          <strong>Body check (optional, only if you use it):</strong> after you agree each time, the photo you choose is sent once to Groq, which may process it
          outside India, to write a few notes on posture and which areas to train. Levlofit does not store the photo or the notes, and no body-fat, weight or
          health judgement is made. For adults only.
        </p>
        <p>
          <strong>Packaged foods (optional, only if you use it):</strong> when you scan or type a barcode in the food diary, the camera image is read on your
          phone and never leaves it; only the barcode number is sent to Open Food Facts to look the product up, with no account or personal details. The
          products you save (name, brand, values per 100 g, barcode and where the values came from) are stored with your account like your other diary
          entries and deleted with it.
        </p>
      </>
    ),
  },
  {
    id: "use",
    title: "Why we use it",
    body: (
      <ul>
        <li>To build your workout and food plan, check it against your numbers, and explain it.</li>
        <li>To answer your questions in Levlofit AI.</li>
        <li>To reply to messages you send us.</li>
        <li>To keep the service secure and working.</li>
      </ul>
    ),
  },
  {
    id: "processors",
    title: "Who processes it",
    body: (
      <>
        <p>We use a small number of providers, each only for its job:</p>
        <ul>
          <li>
            <strong>Supabase</strong> provides our database and file storage. It stores your account, app data and photos, and receives messages sent through
            this website&rsquo;s contact form.
          </li>
          <li>
            <strong>Groq</strong> runs Levlofit AI and may process your messages outside India. See below for exactly what it receives.
          </li>
          <li>
            <strong>Cloudflare</strong> may answer for Levlofit AI when Groq is busy or down. See &ldquo;If Groq is busy or down&rdquo; below.
          </li>
          <li>
            <strong>Tavily</strong> runs the web search behind Levlofit AI&rsquo;s answers about recent things. It receives a few topic words, never your account or
            profile, and may process them outside India. See &ldquo;Web search&rdquo; below.
          </li>
          <li>
            <strong>Europe PMC, MedlinePlus and Wikipedia</strong> receive a few topic words when you ask a question about facts or evidence. See &ldquo;Research
            search&rdquo; below.
          </li>
          <li>
            <strong>Open Food Facts</strong> receives a barcode number, and your IP address, only when you look up a packaged food.
          </li>
          <li>
            <strong>Google</strong>, only if you choose to sign in with Google.
          </li>
          <li>
            <strong>Google Fonts</strong> supplies the fonts the app uses. When the app downloads them, Google&rsquo;s servers may receive your IP address.
          </li>
          <li>
            <strong>ExerciseDB</strong> (AscendAPI) supplies the exercise animations. When the app loads them, its servers may receive your IP address.
          </li>
          <li>
            <strong>Brevo</strong> sends our sign-up and password emails, and emails each feedback you send in the app to the Levlofit team, with your account
            email so we can reply.
          </li>
          <li>
            <strong>Cloudflare</strong> (Pages) hosts this website, the Android download and the iPhone web app. The website&rsquo;s fonts are served with the site itself, not loaded from Google. The app asks this
            website once per start whether a newer version exists, so the host may receive your IP address.
          </li>
          {/* REVIEW GATE: publish with the release that turns on the sign-up check (captcha in Supabase Auth). */}
          <li>
            <strong>Cloudflare Turnstile</strong> checks that a real person is signing up, signing in with a password or asking for a new code, only when that check is
            switched on. It runs on our check page and receives your IP address and technical details about your browser and device, not your email or password. Our
            sign-in provider sends Cloudflare only the check&rsquo;s result token and your IP address to confirm it.
          </li>
        </ul>
        {/* REVIEW GATE: the two paragraphs below (what Levlofit AI sends, and the summary and coach-action paragraph) describe the coach-chat code in this repository. Publish them only after the
            deployed coach-chat function is confirmed to match it and LLM_BASE_URL is confirmed unset or pointing at Groq. */}
        <p>
          <strong>What Levlofit AI sends to Groq.</strong> Each time you send a message, our server sends Groq: your message as you typed it (trimmed, up to 2,000 characters; if it is not in English, Groq first puts it into English, and that English is saved with it), and up to 12
          earlier messages from that chat; your first name; your equipment, training days, session length, daily activity, sleep hours, water target and the weekdays and time of day you can train; the date,
          goal and minutes of each workout logged in the last 14 days; a short brief from your logs (sessions logged in the last 14 days and the last one, how many days you kept the food diary, the date of your last quick test, your next planned run), your last three answers to the coach’s own check-ins (such as how your first week went), the foods you told it you can eat more of or will not eat, whether you want protein powder, and the coach’s next check-in question with the reason it is due (your body type, waist, photos and answers about health, pain or pregnancy are left out); a summary of your current plan (phase, weight goal, goals and levels, sessions per week, next steps, and
          calorie and protein targets, with the BMR, activity factor and maintenance estimate behind them); this week&rsquo;s sessions as the Train tab shows them (moves, sets, reps, rest); the facts you confirmed in Memory (an injury fact only when your chat is about training, movement or pain, at most three;
          suggestions you have not confirmed are never sent); and two yes-or-no flags: whether your health check asks you to see a doctor first, and
          whether you noted an injury (in your health check or as a confirmed Memory fact).
        </p>
        <p>
          Only when your chat is about food, or a reply has to be checked against your food settings, it also sends the day of planned meals you last opened in Food, your diet type,
          allergies and intolerances, foods you exclude, food budget and any suggested supplements, the health conditions and protein shakes a day you chose in
          Build my plate, your kitchen equipment, cooking time, meals from a hostel or PG mess and your own kitchen notes, and your food diary totals for each of the last 7 days you
          logged (energy, protein, carbohydrate, fat and fibre; not the foods themselves).
        </p>
        <p>
          Only when your chat is about lifting, it sends, for each move you
          logged in the last 14 days, its name, how many days you trained it, the last day and your best set (reps and weight).
        </p>
        <p>
          Only when your chat is about
          your progress (results, consistency, effort, soreness or pain, weight), it sends figures our server works out from your records: sessions logged in
          the last 28 days against your plan, your effort ratings, how many sessions you marked as mildly painful or stopped by pain, your weight trend over
          6 weeks as a percentage a week (not your weight itself), and your food diary averages against your targets.
        </p>
        <p>
          Only when your chat is about
          steps or walking, and only if you switched on sharing on the app&rsquo;s Today page, it sends your daily step totals for the last 7 days from
          Health Connect.
        </p>
        <p>
          The app also tells our server the country your mobile network reports, so an emergency reply names the right number; it is not
          saved or sent to Groq.
        </p>
        <p>
          In a long chat it also sends the running summary of that chat&rsquo;s older messages, as part of the chat. To write that summary, our server sends
          Groq only the previous summary and the older messages of that chat, nothing else. Only when you ask to change today&rsquo;s session, it sends the
          names of today&rsquo;s moves and the replacements Levlofit has checked against your equipment and injury notes; when you ask about training and noted an injury, or slept very little, a
          short list of moves that fit you, never which joint it is about; when you ask to train on another day,
          the free days later this week; when you ask for an easier day, only that a lighter session is possible. Only when you ask to log something you
          ate, it sends the names of up to 30 foods from your own food diary that fit your diet, so it can propose diary entries for you to confirm. Only when you ask to change your body goal, diet pace or
          training days, it sends your current pace and, for each change your plan&rsquo;s checks allow, the calorie, protein and training-day figures the
          plan engine would set; nothing changes unless you confirm.
        </p>
        <p>
          {/* REVIEW GATE (legal): level check and research search (2026-10-28); publish with the coach-chat deploy that adds them. */}
          <strong>Level check.</strong> Only during setup or when you edit your goals, if you do the level check, Groq receives your age, sex, height, weight, body
          type, body goal, daily activity, training days and session length, equipment, your goals and how you rated yourself in each, two yes-or-no
          flags (whether you reported a medical condition and whether you noted an injury, not what they are) and the answers you type in that chat.
          We do not keep that chat; only the levels it suggests are saved to your account. You can skip it and use your own ratings.
        </p>
        <p>
          <strong>Research search.</strong> When you ask Levlofit AI a question about facts or evidence, our server sends a few topic words taken from
          your question to Europe PMC (run by EMBL-EBI), MedlinePlus (run by the US National Library of Medicine) and Wikipedia (run by the Wikimedia Foundation) to find review articles, a health topic and a short summary.
          Numbers, names inside a sentence and common personal words are removed first, and nothing from your profile, plan, logs or Memory is sent.
          The search comes from our server, so those services do not see your IP address. A word that opens a sentence is searched as written, so
          leave out details you do not want searched.
        </p>
        <p>
          <strong>Web search.</strong> When you ask Levlofit AI about something recent, such as news, prices, a launch or a new study, our server may send a few topic
          words from your question to Tavily, a web search service, and use the pages it finds in the answer, with links. The words are picked the same way as for
          research search: numbers, names inside a sentence and common personal words are removed first, and nothing from your profile, plan, logs or Memory is sent.
          The search comes from our server, so Tavily does not see your IP address or who asked. We allow up to 5 of these searches a day for each person. When web
          search is off or the day&rsquo;s searches are used up, nothing is sent and the coach answers from the Handbook.
        </p>
        {/* REVIEW GATE: this text and the app's policy must be live before LLM_DATA_APPROVED names cloudflare (TRD section 4). */}
        <p>
          <strong>If Groq is busy or down.</strong> Cloudflare (its Workers AI service) may answer instead. It then receives exactly what Groq would have received for
          that message or level check, and may process it outside India. Cloudflare says it neither stores this nor trains AI models on it. Your body check photo
          never goes to Cloudflare. We will name any other AI provider here before it is switched on.
        </p>
        <p>
          Outside the level check, Groq does not receive your email, account ID, year of birth, sex, height, weight, waist or other measurements, body type, health check answers, the
          injury you described in your health check (an injury fact you confirm in Memory is sent as described above), photos, set logs outside lifting questions, water or habit logs, your effort or pain answers, or feedback. It also receives passages from Levlofit&rsquo;s
          Handbook that match your question; these are Levlofit&rsquo;s own text, not your data. Your calorie and protein targets are worked out from your weight,
          height, age and sex, so your approximate weight can be calculated from them. Anything you type in a message is sent as written, so leave out details you
          do not want shared.
        </p>
      </>
    ),
  },
  {
    id: "keep",
    title: "How long we keep it",
    body: (
      <>
        <p>
          Your account data is kept until you delete your account. When you delete it in the app, our server first deletes your progress photos and profile picture.
          If that fails, your account is not deleted, and you can try again. Once they are gone, your account is deleted, and with it the records linked to it in
          our database: your profile and answers, goals, plans, logs, food diary, saved packaged foods and recipes, measurements, chats and their summaries, Levlofit AI memory facts and notes,
          the session changes you were offered or confirmed, reminder settings, feedback and error reports. If you tell the chat about a warning sign such as chest pain or fainting, we add it to your health check, and your sessions stay locked until you say a doctor has cleared you.
          If deleting the account itself fails after the photos are gone, the photos stay deleted, everything else stays, and you can try again. Reminders
          scheduled on your phone and the app&rsquo;s offline copy of your plan are removed when you delete your account or sign out.
        </p>
        <p>
          We back up the database every day and before major updates. Backups are encrypted before they leave our server, kept privately (on our own
          device and in our private GitHub storage, which cannot read them) and deleted within 90 days; daily copies within 30. If you delete your
          account, your data stays in such a backup until it is deleted; we never restore it into the live service except to recover from a fault, and then we
          delete your account again. Copies may also remain for a short time in our service providers&rsquo; backups and logs, under their own retention
          practices. Messages already sent to Groq to answer your questions cannot be deleted by us; Groq handles them under its own terms. Contact form messages
          are not linked to your account. We delete them manually once the matter is handled.
        </p>
      </>
    ),
  },
  {
    id: "rights",
    title: "Your rights",
    body: (
      <>
        <p>
          Under India&rsquo;s Digital Personal Data Protection Act, 2023, you can ask to see, correct or erase your personal data, withdraw consent, and raise a
          grievance. Most of this you can do in the app: edit most answers in Your profile and in the settings of your plan (email us to correct the rest), or delete your account in Your profile (steps, including deleting without the app: <Link href="/delete-account">delete your account</Link>).
        </p>
        <p>
          You can also nominate someone to exercise these rights for you if you die or become unable to. Tell us their name and email from your account email.
        </p>
        <p>
          For anything else, email {CONTACT_EMAIL}. This is also our grievance contact. We reply within 30 days. If you are not satisfied with our answer,
          you can complain to the Data Protection Board of India.
        </p>
      </>
    ),
  },
  {
    id: "age",
    title: "Age",
    body: <p>Levlofit is for adults aged 18 to 80. We do not knowingly collect data from anyone younger.</p>,
  },
  {
    id: "security",
    title: "Security",
    body: (
      <p>
        Data travels over encrypted connections. Each person can read only their own data, enforced by the database itself, and your plan targets are
        calculated on our server. No system is perfectly secure, so tell us at once if you think something is wrong.
      </p>
    ),
  },
  {
    id: "changes",
    title: "Changes",
    body: <p>If we change this policy, we update the date at the top. If a change affects how your data is used, we tell you in the app first.</p>,
  },
];

export default function Privacy() {
  return (
    <LegalPage
      title="Privacy policy"
      intro="What Levlofit collects, why, who processes it, and how you delete it. Written to be read, not skimmed past."
      updated="24 December 2026"
      sections={sections}
    />
  );
}
