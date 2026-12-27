import type { Level } from './types';

/**
 * «Exponé un tema»: hablar solo, en voz alta, cada vez más tiempo.
 * Cada tema trae la consigna, preguntas-guía (alcanzan para 4 minutos) y frases útiles.
 */
export interface TalkTopic {
  id: string;
  level: Level;
  title: string;
  /** Consigna en inglés. */
  prompt: string;
  /** Preguntas-guía: se usan las primeras 3 para un minuto y se van sumando. */
  ask: string[];
  /** Frases para usar: [inglés, español]. */
  useful: [string, string][];
}

export const TALKS: TalkTopic[] = [
  // ───── A1 ─────
  {
    id: 'about-me', level: 'A1', title: 'Quién sos', prompt: 'Introduce yourself.',
    ask: ['What is your name and where are you from?', 'What do you do?', 'What do you like doing?', 'Who do you live with?', 'What are you like?', 'What languages do you speak?', 'What do you want to do this year?', 'What makes you happy?'],
    useful: [["I'm originally from…", 'Soy de… (de origen)'], ['In my free time, I…', 'En mi tiempo libre…'], ["I'm the kind of person who…", 'Soy de esas personas que…'], ["That's a bit about me.", 'Eso es un poco sobre mí.']],
  },
  {
    id: 'my-day', level: 'A1', title: 'Un día normal', prompt: 'Describe a normal day in your life.',
    ask: ['What time do you get up?', 'What do you do in the morning?', 'What do you do after work?', 'What do you usually eat?', 'How do you get around?', 'What is the best part of your day?', 'What is different at the weekend?', 'What do you do before you go to bed?'],
    useful: [['First thing in the morning, I…', 'Apenas me levanto…'], ['After that, …', 'Después de eso…'], ['I usually…, but sometimes…', 'Normalmente…, pero a veces…'], ['At the end of the day, …', 'Al final del día…']],
  },
  {
    id: 'my-family', level: 'A1', title: 'Tu gente', prompt: 'Talk about your family or your friends.',
    ask: ['Who are the important people in your life?', 'What are they like?', 'What do they do?', 'What do you do together?', 'Who do you talk to the most?', 'Who makes you laugh?', 'How often do you see them?', 'What do you miss about them?'],
    useful: [["I'm really close to…", 'Soy muy unido a…'], ['We get along really well.', 'Nos llevamos muy bien.'], ["He's / She's really easy-going.", 'Es muy tranquilo/a.'], ['We always…', 'Siempre…']],
  },
  {
    id: 'my-place', level: 'A1', title: 'Dónde vivís', prompt: 'Describe the place where you live.',
    ask: ['Where do you live?', 'What is there near your home?', 'What is your room like?', 'What do you like about it?', 'What don’t you like about it?', 'Who are your neighbours?', 'What can you do there at the weekend?', 'Do you want to stay there?'],
    useful: [['There’s a… just around the corner.', 'Hay un/a… a la vuelta.'], ["It's close to…", 'Queda cerca de…'], ['The best thing about it is…', 'Lo mejor es…'], ['The only problem is…', 'El único problema es…']],
  },
  // ───── A2 ─────
  {
    id: 'last-weekend', level: 'A2', title: 'El fin de semana pasado', prompt: 'Tell us about your last weekend.',
    ask: ['Where did you go?', 'Who were you with?', 'What was the best moment?', 'What did you eat?', 'What was the weather like?', 'Did anything unexpected happen?', 'How did you feel on Sunday night?', 'What are you going to do next weekend?'],
    useful: [['It all started on Friday, when…', 'Todo empezó el viernes, cuando…'], ['We ended up…', 'Terminamos…'], ['It turned out that…', 'Resultó que…'], ["I'd do it again.", 'Lo haría de nuevo.']],
  },
  {
    id: 'favourite-food', level: 'A2', title: 'Una comida que te gusta', prompt: 'Describe a dish you love and how to make it.',
    ask: ['What is it?', 'What do you need to make it?', 'How do you make it, step by step?', 'When do people eat it?', 'Who taught you to make it?', 'What does it taste like?', 'What do you drink with it?', 'How is it different from the food where you live now?'],
    useful: [["It's made with…", 'Se hace con…'], ['First you…, then you…', 'Primero…, después…'], ['It tastes a bit like…', 'Tiene un gusto parecido a…'], ['You have to try it!', '¡Tenés que probarlo!']],
  },
  {
    id: 'a-trip', level: 'A2', title: 'Un viaje', prompt: 'Talk about a trip you remember well.',
    ask: ['Where did you go and when?', 'How did you get there?', 'What did you see?', 'Who did you meet?', 'What went wrong?', 'What surprised you?', 'What did you bring back?', 'Would you go back?'],
    useful: [['It took us … to get there.', 'Tardamos … en llegar.'], ['What I liked most was…', 'Lo que más me gustó fue…'], ["I'll never forget…", 'Nunca me voy a olvidar de…'], ["If you ever go there, …", 'Si alguna vez vas, …']],
  },
  {
    id: 'a-friend', level: 'A2', title: 'Un amigo o una amiga', prompt: 'Describe a good friend.',
    ask: ['How did you meet?', 'What does your friend look like?', 'What is your friend like?', 'What do you have in common?', 'How are you different?', 'What is the funniest thing you did together?', 'When did this friend help you?', 'How do you keep in touch?'],
    useful: [['We met through…', 'Nos conocimos por…'], ['We have a lot in common.', 'Tenemos mucho en común.'], ['I can always count on him / her.', 'Siempre puedo contar con él / ella.'], ["We've been friends for…", 'Somos amigos desde hace…']],
  },
  {
    id: 'free-time', level: 'A2', title: 'Tu pasatiempo', prompt: 'Talk about something you enjoy doing.',
    ask: ['What is it?', 'How did you start?', 'What do you need to do it?', 'How often do you do it?', 'Why do you like it?', 'What was hard at the beginning?', 'What are you going to try next?', 'What would you tell a beginner?'],
    useful: [['I got into it when…', 'Me enganché cuando…'], ['It helps me to…', 'Me ayuda a…'], ["I'm getting better at it.", 'Estoy mejorando.'], ['You should give it a go.', 'Deberías probarlo.']],
  },
  // ───── B1 ─────
  {
    id: 'moving-abroad', level: 'B1', title: 'Irse a vivir a otro país', prompt: 'What is it like to move to another country?',
    ask: ['Why do people move abroad?', 'What is the hardest part?', 'What do you gain?', 'What do you miss?', 'How do you make friends?', 'How does the language change things?', 'What would you do differently?', 'What advice would you give?'],
    useful: [['To be honest, it was harder than I expected.', 'La verdad, fue más difícil de lo que esperaba.'], ['It took me a while to get used to…', 'Me llevó un tiempo acostumbrarme a…'], ['On the plus side, …', 'Del lado bueno, …'], ['Looking back, …', 'Mirando para atrás, …']],
  },
  {
    id: 'a-job', level: 'B1', title: 'Un trabajo que tuviste', prompt: 'Talk about a job you have had.',
    ask: ['What did you do exactly?', 'How did you get the job?', 'What was a normal shift like?', 'What were your workmates like?', 'What was the hardest part?', 'What did you learn?', 'Why did you leave, or why do you stay?', 'What would your ideal job be?'],
    useful: [['I was in charge of…', 'Estaba a cargo de…'], ['It involved…', 'Consistía en…'], ['I picked up a lot of…', 'Aprendí un montón de…'], ['It taught me how to…', 'Me enseñó a…']],
  },
  {
    id: 'something-you-learned', level: 'B1', title: 'Algo que te costó aprender', prompt: 'Describe something that was difficult for you to learn.',
    ask: ['What was it?', 'Why did you want to learn it?', 'What was difficult?', 'Who helped you?', 'Did you ever want to give up?', 'What finally worked?', 'How do you use it now?', 'What do you want to learn next?'],
    useful: [['I kept making the same mistake.', 'Seguía cometiendo el mismo error.'], ['I was about to give up when…', 'Estaba por abandonar cuando…'], ['What really helped was…', 'Lo que de verdad ayudó fue…'], ['It finally clicked.', 'Al final me cayó la ficha.']],
  },
  {
    id: 'phones', level: 'B1', title: 'El celular en tu vida', prompt: 'Do phones make our lives better or worse?',
    ask: ['How much do you use your phone?', 'What is it good for?', 'What problems does it cause?', 'How was life before phones?', 'Do phones affect how you sleep or concentrate?', 'What about children?', 'Have you tried using it less?', 'What is your conclusion?'],
    useful: [['On the one hand, …, on the other hand, …', 'Por un lado…, por el otro…'], ['The thing is, …', 'La cosa es que…'], ["I've noticed that…", 'Me di cuenta de que…'], ['It depends on how you use it.', 'Depende de cómo lo uses.']],
  },
  {
    id: 'a-problem', level: 'B1', title: 'Un problema que resolviste', prompt: 'Tell us about a problem you solved.',
    ask: ['What was the situation?', 'How did it start?', 'How did you feel?', 'What did you try first?', 'Who did you talk to?', 'How did you solve it?', 'What would have happened if you had done nothing?', 'What did you learn from it?'],
    useful: [['The problem was that…', 'El problema era que…'], ['I had no idea what to do.', 'No tenía ni idea de qué hacer.'], ['In the end, …', 'Al final, …'], ["If it happens again, I'll…", 'Si vuelve a pasar, voy a…']],
  },
  {
    id: 'your-country', level: 'B1', title: 'Tu país para alguien de afuera', prompt: 'Explain your country to someone who has never been there.',
    ask: ['Where is it and what is it like?', 'What are people like?', 'What should a visitor see?', 'What do people eat and drink?', 'What is a typical Sunday like?', 'What do people from other countries get wrong about it?', 'What would you change?', 'What are you proud of?'],
    useful: [["It's a small country between…", 'Es un país chico entre…'], ["It's known for…", 'Es conocido por…'], ['People tend to…', 'La gente suele…'], ["What most people don't know is that…", 'Lo que casi nadie sabe es que…']],
  },
  // ───── B2 ─────
  {
    id: 'turning-point', level: 'B2', title: 'Una decisión que te cambió la vida', prompt: 'Talk about a decision that changed your life.',
    ask: ['What was going on at the time?', 'What options did you have?', 'What made you decide?', 'How did other people react?', 'What happened straight afterwards?', 'What would your life be like if you had chosen differently?', 'What do you regret, if anything?', 'What did it teach you about yourself?'],
    useful: [['At the time, I had been…', 'En ese momento, yo venía…'], ['I was torn between… and…', 'Estaba dividido entre… y…'], ['Had I known…, I would have…', 'De haber sabido…, habría…'], ['It turned out to be the best thing I could have done.', 'Resultó ser lo mejor que podía haber hecho.']],
  },
  {
    id: 'city-country', level: 'B2', title: '¿Ciudad o campo?', prompt: 'Is it better to live in a city or in the country?',
    ask: ['What does each place offer?', 'Which one have you lived in?', 'How does it affect your work?', 'How does it affect your relationships?', 'Where would you bring up children?', 'What do people who disagree with you say?', 'How do you answer them?', 'What will change in the future?'],
    useful: [["I'd argue that…", 'Yo diría que… (argumento)'], ['Having lived in both, …', 'Habiendo vivido en los dos, …'], ["That said, …", 'Dicho eso, …'], ['It all comes down to…', 'Todo se reduce a…']],
  },
  {
    id: 'work-life', level: 'B2', title: 'Trabajar para vivir', prompt: 'How important should work be in our lives?',
    ask: ['What does work give us besides money?', 'When does it become too much?', 'How do different countries see it?', 'What have you seen in your own jobs?', 'What would you do if money were not a problem?', 'Is it lazy to want to work less?', 'What should companies change?', 'Where do you draw the line?'],
    useful: [['We tend to take it for granted that…', 'Solemos dar por sentado que…'], ["There's more to life than…", 'Hay más en la vida que…'], ["I've always believed that…", 'Siempre creí que…'], ['At the end of the day, …', 'En definitiva, …']],
  },
  {
    id: 'a-story', level: 'B2', title: 'Una historia que siempre contás', prompt: 'Tell a story you always tell.',
    ask: ['When and where did it happen?', 'What had happened before?', 'Who was there?', 'What were you doing when it started?', 'What was the most intense moment?', 'What did people say?', 'How did it end?', 'Why do you still tell it?'],
    useful: [['So there I was, … when suddenly…', 'Así que ahí estaba yo, … cuando de repente…'], ['By the time we got there, …', 'Para cuando llegamos, …'], ["You won't believe what happened next.", 'No vas a creer lo que pasó después.'], ['To this day, …', 'Hasta el día de hoy, …']],
  },
  {
    id: 'photo', level: 'B2', title: 'Una foto que te importa', prompt: 'Describe a photo that means something to you.',
    ask: ['What can you see in it?', 'Who took it and when?', 'What was happening outside the frame?', 'What had happened just before?', 'How does it make you feel?', 'Why did you keep it?', 'Do we take too many photos these days?', 'What makes a photo good?'],
    useful: [['In the foreground, … In the background, …', 'En primer plano… Al fondo…'], ['It must have been taken in…', 'Debe haber sido tomada en…'], ['It reminds me of…', 'Me recuerda a…'], ["What you can't see is that…", 'Lo que no se ve es que…']],
  },
  {
    id: 'learning-language', level: 'B2', title: 'Cómo se aprende un idioma', prompt: 'What is the best way to learn a language?',
    ask: ['What have you tried?', 'What was a waste of time?', 'What role do mistakes play?', 'Can you learn without living abroad?', 'How do you deal with being nervous?', 'What do teachers do well, and what do they miss?', 'How does another language change you?', 'What would your ideal plan look like?'],
    useful: [["What's worked for me is…", 'Lo que me funcionó a mí es…'], ["There's no point in… if…", 'No tiene sentido… si…'], ['The more you…, the more…', 'Cuanto más…, más…'], ["It's not so much about… as about…", 'No se trata tanto de… sino de…']],
  },
  // ───── C1 ─────
  {
    id: 'technology-control', level: 'C1', title: '¿Quién maneja a quién?', prompt: 'Do we control technology, or does it control us?',
    ask: ['What do you mean by control?', 'Where do you see it in everyday life?', 'Who benefits from it?', 'What is the strongest argument against your view?', 'Is it a personal or a social problem?', 'What rules would make sense?', 'What are we losing without noticing?', 'What do you expect in ten years?'],
    useful: [['What strikes me is how…', 'Lo que me llama la atención es cómo…'], ['Not only does it…, but it also…', 'No solo…, sino que además…'], ['One could argue that…', 'Se podría argumentar que…'], ['That argument falls apart when…', 'Ese argumento se cae cuando…']],
  },
  {
    id: 'success', level: 'C1', title: 'Qué es tener éxito', prompt: 'What does it mean to be successful?',
    ask: ['How do most people define success?', 'Where does that idea come from?', 'How has your own definition changed?', 'Who do you consider successful, and why?', 'What price do people pay for it?', 'Can you fail and still be successful?', 'How much is down to luck?', 'What will matter to you when you are eighty?'],
    useful: [['We are led to believe that…', 'Nos hacen creer que…'], ['Rarely do we stop to…', 'Rara vez nos detenemos a…'], ["It's largely a matter of…", 'Es en gran parte una cuestión de…'], ['Were I to start again, …', 'Si volviera a empezar, …']],
  },
  {
    id: 'identity', level: 'C1', title: 'Ser de un lugar', prompt: 'How much does the place you come from define who you are?',
    ask: ['What did you take from your home without realising?', 'What did you only notice after leaving?', 'Do you feel different in another language?', 'Can you belong to two places?', 'What stereotypes bother you?', 'What would you keep and what would you leave behind?', 'How do people treat you as an outsider?', 'So where is home?'],
    useful: [['It was only when I left that I realised…', 'Recién cuando me fui me di cuenta de que…'], ["I'd be lying if I said…", 'Mentiría si dijera que…'], ['For better or worse, …', 'Para bien o para mal, …'], ['What it boils down to is…', 'A lo que se reduce es a…']],
  },
];

/** Cuánto hablar: se empieza corto y se sube al completar intentos. A1 arranca en medio minuto. */
export const GOALS = [0.5, 1, 2, 3, 4] as const;

/** Cómo se arma la exposición según el tiempo: desde qué parte (0–1) toca cada cosa. */
export const PLAN: Record<number, { at: number; es: string; en: string }[]> = {
  0.5: [
    { at: 0, es: 'Decí de qué vas a hablar', en: "I'm going to talk about…" },
    { at: 0.25, es: 'Contá una o dos cosas', en: 'For example, …' },
    { at: 0.8, es: 'Cerrá', en: "And that's it, really." },
  ],
  1: [
    { at: 0, es: 'Presentá el tema', en: "I'd like to talk about…" },
    { at: 0.2, es: 'Primera idea y un ejemplo', en: 'First of all, … For example, …' },
    { at: 0.55, es: 'Segunda idea', en: 'Another thing is that…' },
    { at: 0.85, es: 'Cerrá', en: 'So, all in all, …' },
  ],
  2: [
    { at: 0, es: 'Presentá el tema y por qué te importa', en: "I'd like to talk about… It matters to me because…" },
    { at: 0.15, es: 'Primera idea, con un ejemplo tuyo', en: 'To start with, … I remember once…' },
    { at: 0.45, es: 'Segunda idea o el otro lado', en: 'On the other hand, …' },
    { at: 0.72, es: 'Qué aprendiste o qué pensás', en: "What I've learned is that…" },
    { at: 0.9, es: 'Cerrá', en: 'So, to sum up, …' },
  ],
  3: [
    { at: 0, es: 'Presentá el tema y qué vas a contar', en: "I'm going to talk about…, and I'll start with…" },
    { at: 0.12, es: 'El contexto: cuándo, dónde, quiénes', en: 'Let me give you some background.' },
    { at: 0.3, es: 'Una historia o un ejemplo largo', en: 'The best example I can think of is…' },
    { at: 0.55, es: 'El otro lado: dudas, problemas', en: 'Having said that, …' },
    { at: 0.75, es: 'Tu opinión y por qué', en: 'Personally, I think… because…' },
    { at: 0.92, es: 'Cerrá volviendo al principio', en: 'Going back to what I said at the beginning, …' },
  ],
  4: [
    { at: 0, es: 'Enganchá: una pregunta o una anécdota', en: 'Have you ever wondered…?' },
    { at: 0.1, es: 'El tema y tus tres puntos', en: 'There are three things I want to mention.' },
    { at: 0.2, es: 'Punto 1, con una historia', en: 'The first one is… I remember…' },
    { at: 0.42, es: 'Punto 2, con comparación', en: 'The second point is… Compared to…' },
    { at: 0.62, es: 'Punto 3, o lo que diría alguien en contra', en: 'Some people would say that…, but…' },
    { at: 0.8, es: 'Tu opinión y qué cambiaría', en: "If it were up to me, I'd…" },
    { at: 0.93, es: 'Cerrá con una idea para recordar', en: "If there's one thing to remember, it's…" },
  ],
};
