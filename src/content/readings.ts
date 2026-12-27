import type { Level } from './types';

/**
 * «Leé en voz alta»: textos cortos escritos para los sonidos que más le cuestan a quien habla español.
 * Los demás textos de la sección salen de los modelos de Escribir y de los cuentos.
 */
export interface SoundText {
  id: string;
  level: Level;
  title: string;
  /** Qué sonido se trabaja y cómo se hace. */
  tip: string;
  /** Palabras clave del sonido, para probar sueltas. */
  words: string[];
  text: string;
  es: string;
}

export const SOUND_TEXTS: SoundText[] = [
  {
    id: 'snd-s', level: 'A1', title: 'La s sin «e» adelante', words: ['Spain', 'street', 'school', 'stop', 'speak'],
    tip: 'Speak no es «espeak». Empezá soplando la s, como una víbora (sssss), y recién después sumá el resto: sss-peak.',
    text: 'Steve starts school in Spain in September. He speaks Spanish with the students on his street. After school, he stops at a small store and buys a snack. Sometimes it snows, so he stays inside and studies.',
    es: 'Steve empieza la escuela en España en septiembre. Habla español con los estudiantes de su calle. Después de la escuela, para en una tienda chica y compra algo para picar. A veces nieva, así que se queda adentro y estudia.',
  },
  {
    id: 'snd-h', level: 'A1', title: 'La h suena', words: ['house', 'happy', 'hungry', 'help', 'home'],
    tip: 'La h inglesa es un soplido suave, como cuando empañás un vidrio. No es muda, y tampoco raspa como la jota.',
    text: 'Harry has a happy home. His house is on a hill, and he has half an hour to have breakfast. He is always hungry! His sister Hannah helps him with his homework, but he hates history.',
    es: 'Harry tiene un hogar feliz. Su casa está en una colina y tiene media hora para desayunar. ¡Siempre tiene hambre! Su hermana Hannah lo ayuda con los deberes, pero él odia historia.',
  },
  {
    id: 'snd-i', level: 'A2', title: 'Ship y sheep: la i corta y la larga', words: ['ship', 'sheep', 'live', 'leave', 'bit', 'beat'],
    tip: 'La larga (sheep) se hace sonriendo y se estira. La corta (ship) es floja y rápida, a mitad de camino entre nuestra i y nuestra e.',
    text: 'I live near the beach, but I need to leave this week. The seats on the ship are cheap, and the trip is quick. I will sit, eat a bit of fish and read. It is easy to sleep when you feel the sea beneath you.',
    es: 'Vivo cerca de la playa, pero tengo que irme esta semana. Los asientos del barco son baratos y el viaje es rápido. Me voy a sentar, comer un poco de pescado y leer. Es fácil dormir cuando sentís el mar debajo.',
  },
  {
    id: 'snd-v', level: 'A2', title: 'La v no es b', words: ['very', 'berry', 'vote', 'boat', 'vet', 'bet'],
    tip: 'Para la v, apoyá los dientes de arriba en el labio de abajo y hacé vibrar. Para la b, cerrá los dos labios.',
    text: 'Vicky drives a very big van to the village every November. She brings vegetables, bread and berries. Her brother lives in the valley above the river. They have never lived together, but they visit each other in the holidays.',
    es: 'Vicky maneja una camioneta muy grande al pueblo todos los noviembres. Lleva verduras, pan y frutos rojos. Su hermano vive en el valle arriba del río. Nunca vivieron juntos, pero se visitan en las vacaciones.',
  },
  {
    id: 'snd-ed', level: 'A2', title: 'El pasado en -ed', words: ['worked', 'played', 'wanted', 'stopped', 'needed'],
    tip: 'Casi nunca se dice «ed»: worked suena «uorkt» y played suena «pleid». Solo suena como una sílaba más después de t o d: wanted, needed.',
    text: 'I worked late, walked home and cooked some pasta. Then I called my mum and we talked for an hour. I wanted to watch a film, but I needed to sleep, so I closed the laptop, brushed my teeth and turned off the light.',
    es: 'Trabajé hasta tarde, caminé a casa y cociné unos fideos. Después llamé a mi mamá y hablamos una hora. Quería ver una película, pero necesitaba dormir, así que cerré la laptop, me lavé los dientes y apagué la luz.',
  },
  {
    id: 'snd-th', level: 'B1', title: 'La th: think y this', words: ['think', 'three', 'this', 'mother', 'weather', 'both'],
    tip: 'Asomá apenas la lengua entre los dientes. En think solo sale aire; en this, además, vibra la garganta. No es t, ni d, ni s.',
    text: 'I think the weather this Thursday is better than the weather they had last month. My mother and father both have their birthday on the third, so there will be three cakes: one for him, one for her, and another for everyone else.',
    es: 'Creo que el tiempo de este jueves es mejor que el que tuvieron el mes pasado. Mi madre y mi padre cumplen años los dos el día tres, así que va a haber tres tortas: una para él, una para ella y otra para todos los demás.',
  },
  {
    id: 'snd-sh', level: 'B1', title: 'Sh y ch', words: ['shop', 'chop', 'wash', 'watch', 'share', 'chair'],
    tip: 'Sh es el sonido para pedir silencio, y dura lo que quieras. Ch es un golpe: arranca con la lengua pegada arriba.',
    text: 'She chose a cheap chair in a shop near the church. The shop assistant showed her a better one, but she should watch her cash. She shared some chips with the children, washed the dishes and watched a short show.',
    es: 'Eligió una silla barata en un negocio cerca de la iglesia. El vendedor le mostró una mejor, pero tiene que cuidar la plata. Compartió unas papas fritas con los chicos, lavó los platos y miró un programa corto.',
  },
  {
    id: 'snd-end', level: 'B1', title: 'Los finales que nos comemos', words: ['months', 'asked', 'world', 'friends', 'texts', 'changed'],
    tip: 'En español casi no hay palabras que terminen en varias consonantes. Hacelas todas, aunque suenen cortitas: si te comés el final, se pierde el plural o el pasado.',
    text: 'My friends asked about the next six months. I told them that things had changed: I had saved some money, sent lots of texts and found a room. The world looks different when you plan the first steps and trust the rest.',
    es: 'Mis amigos preguntaron por los próximos seis meses. Les conté que las cosas habían cambiado: había ahorrado algo de plata, mandado un montón de mensajes y encontrado una habitación. El mundo se ve distinto cuando planeás los primeros pasos y confiás en el resto.',
  },
  {
    id: 'snd-schwa', level: 'B2', title: 'La vocal que casi no suena', words: ['about', 'banana', 'problem', 'camera', 'support', 'today'],
    tip: 'Las sílabas sin fuerza se aflojan todas a un «ə» cortito. Banana no es ba-na-na: es bə-NAA-nə. Exagerá la fuerte y tirá las otras.',
    text: 'About a week ago, a photographer from Canada asked for support with a problem. The camera was fine, but the battery had died in the middle of an important interview. We offered her a banana, a cup of coffee and an extra battery.',
    es: 'Hace más o menos una semana, una fotógrafa de Canadá pidió ayuda con un problema. La cámara estaba bien, pero la batería había muerto en el medio de una entrevista importante. Le ofrecimos una banana, una taza de café y una batería extra.',
  },
  {
    id: 'snd-link', level: 'B2', title: 'Unir las palabras', words: ['pick it up', 'a lot of', 'turn it off', 'want to', 'kind of'],
    tip: 'Si una palabra termina en consonante y la otra empieza con vocal, se pegan: pick it up suena «pi-ki-tap». Leé de a grupos, no de a palabras.',
    text: 'If I find it at all, I will pick it up on the way home. There are a lot of old things in an attic, and most of it is a kind of mess. Turn it off, take it out, and put it in a box. It is as easy as it looks.',
    es: 'Si llego a encontrarlo, lo levanto de camino a casa. Hay un montón de cosas viejas en un altillo, y casi todo es una especie de lío. Apagalo, sacalo y ponelo en una caja. Es tan fácil como parece.',
  },
  {
    id: 'snd-stress', level: 'C1', title: 'Dónde va la fuerza', words: ['photograph', 'photographer', 'photographic', 'economy', 'economic', 'develop'],
    tip: 'La fuerza se muda dentro de la misma familia: PHOtograph, phoTOgrapher, photoGRAphic. Marcala con volumen y largo; si va en otra sílaba, no te entienden.',
    text: 'A photograph can be political, although most photographers insist that their photographic work is not about politics. The economy develops, economic conditions change, and what was once a personal record becomes a record of an entire generation.',
    es: 'Una fotografía puede ser política, aunque la mayoría de los fotógrafos insiste en que su obra no trata de política. La economía se desarrolla, las condiciones económicas cambian, y lo que fue un registro personal se vuelve el registro de toda una generación.',
  },
];
