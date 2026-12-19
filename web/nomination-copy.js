// Short-form campaign leaflets. Candidate names and ability titles come from PERSONAS.
export const NOMINATION_COPY={
 catherine:{
  summary:'«Чёрный лебедь»',metric:'×2',
  trigger:'Пример · «Дебаты»',
  rule:'Цена и награда «Чёрного лебедя» удваиваются. Штрафы прежние.',
  why:'С покупки картин Екатерины начался Эрмитаж. В игре крупные вложения приносят больше голосов.',
  theme:'palace',symbol:'arch',bg:'#07194b',ink:'#ffefcf',accent:'#ffce76',paper:'#163f92',text:'#f9e3bb'
 },
 elizabeth:{
  summary:'Голоса в СФО',metric:'×2',
  trigger:'Города Сибири · Омск',
  rule:'Каждый ваш город в СФО приносит вдвое больше голосов.',
  why:'По сюжету игры союзники Елизаветы в Сибири повторяют её призыв от своего имени.',
  theme:'frost',symbol:'crystal',bg:'#daf2f5',ink:'#073858',accent:'#125b80',paper:'#f9f4e3',text:'#094766'
 },
 catherine_i:{
  summary:'Штраф',metric:'Бонус', transfer:true,
  trigger:'Пример · «Метель»',
  rule:'Штраф «Чёрного лебедя» приносит вам один из двух бонусов на выбор.',
  why:'При дворе опала могла смениться милостью. В игре так же меняется исход неудачного события.',
  theme:'lacquer',symbol:'feather',bg:'#00281f',ink:'#ffefd0',accent:'#f6c77e',paper:'#033e2b',text:'#ffe9bd'
 },
 anna:{
  summary:'Защита',metric:'2 города',
  trigger:'Инфраструктура · бесплатно',
  rule:'В одном или двух своих городах уберите по одному чужому объекту.',
  why:'Отвергнув «Кондиции», Анна вернула себе полноту власти. На поле она возвращает контроль над городами.',
  theme:'letter',symbol:'crown',bg:'#f7e5cd',ink:'#3c1715',accent:'#812124',paper:'#680c1b',text:'#fee2b9'
 },
 nicholas:{
  summary:'Столица',metric:'Отделение', transfer:true,
  trigger:'Столица округа · Москва',
  rule:'В столице округа можно открыть отделение, владея лишь этим городом.',
  why:'При Николае II Транссиб связал далёкие города. На поле опорой сети стали столицы округов.',
  theme:'rail',symbol:'wheel',bg:'#071e38',ink:'#fdf1d5',accent:'#f5ca8f',paper:'#f5e1bf',text:'#112c49'
 },
 milyukov:{
  summary:'«Лебедь»',metric:'Сопернику', transfer:true,
  trigger:'Чёрный лебедь',
  rule:'Отдайте карту любому сопернику. Вкладывать ли деньги, решает он.',
  why:'Милюков был министром иностранных дел. В игре он умеет передать трудный выбор другой стороне.',
  theme:'press',symbol:'fold',bg:'#ffd2af',ink:'#381226',accent:'#a01032',paper:'#441227',text:'#ffe6d2'
 },
 witte:{
  summary:'Объекты',metric:'−1 и +1',
  trigger:'Инфраструктура · бесплатно',
  rule:'Уберите чужой объект в своём городе. Можно поставить свой у соперника.',
  why:'Витте провёл денежную реформу. На поле за защитой своего города следует новая инвестиция.',
  theme:'money',symbol:'coin',bg:'#e5efd4',ink:'#133a27',accent:'#2b5b39',paper:'#f7f3d9',text:'#154d35'
 },
 stolypin:{
  summary:'Два города',metric:'+1 и +1',
  trigger:'Инфраструктура · бесплатно',
  rule:'В одном или двух чужих городах поставьте по одному своему объекту.',
  why:'Аграрная реформа Столыпина охватила многие губернии. В игре он тоже действует сразу в двух местах.',
  theme:'field',symbol:'ear',bg:'#102e1d',ink:'#fdf1ca',accent:'#ffbc42',paper:'#f6e8be',text:'#0f331f'
 },
 lenin:{
  summary:'Пропуск хода',metric:'нет',
  trigger:'Президент и следствие',
  rule:'Ход сохраняется. В начале хода можно бесплатно выйти из‑под следствия.',
  why:'В 1917 году события сменяли друг друга стремительно. Кампания Ленина тоже идёт без пауз.',
  theme:'forward',symbol:'arrow',bg:'#f6dfb9',ink:'#1e1411',accent:'#b91a0b',paper:'#221b15',text:'#fff1d2'
 },
 kolchak:{
  summary:'Сумма 2–5',metric:'шаги ×2',
  trigger:'Бросок · сумма от 2 до 5',
  rule:'При сумме меньше шести выберите обычный или удвоенный путь.',
  why:'В полярных экспедициях Колчак прокладывал курс среди льдов. На поле он тоже выбирает маршрут.',
  theme:'marine',symbol:'compass',bg:'#081d31',ink:'#faecd6',accent:'#ffbf86',paper:'#14344b',text:'#f6ecda'
 },
 kerensky:{
  summary:'Замена',metric:'Иск', transfer:true,
  trigger:'Юрист · ход соперника',
  rule:'Соперник сменил карту у «Юриста»? Вы можете сразу подать на него в суд.',
  why:'Керенский был адвокатом. Как в судебных прениях, он может сразу ответить на ход оппонента.',
  theme:'paper',symbol:'nib',bg:'#f4e5cb',ink:'#161d16',accent:'#00553b',paper:'#043c30',text:'#f8ecd0'
 },
 trotsky:{
  summary:'2 объекта',metric:'Город', transfer:true,
  trigger:'Инфраструктура',
  rule:'Чтобы забрать чужой город, поставьте в нём два своих объекта вместо трёх.',
  why:'Осенью 1917 года Троцкий возглавил Петросовет. Стремительный взлёт подсказал идею перехвата.',
  theme:'sprint',symbol:'two',bg:'#071785',ink:'#fff9e8',accent:'#ff904c',paper:'#faf3e9',text:'#08136e'
 },
 brezhnev:{
  summary:'За круг',metric:'+500 млн ₽',
  trigger:'Доход за круг',
  rule:'За каждый проход «Старта» вы получаете дополнительно 500 млн ₽.',
  why:'Восемнадцать лет у власти подсказали стратегию долгой игры с регулярным пополнением бюджета.',
  theme:'mosaic',symbol:'orbit',bg:'#003d3d',ink:'#fff2d6',accent:'#ffbe44',paper:'#ffe6ad',text:'#003937'
 },
 stalin:{
  summary:'Выплаты в суде',metric:'×2',
  trigger:'Суд · пример выплаты',
  rule:'Выплаты по вашим делам удваиваются. Ответчик всегда идёт под следствие.',
  why:'В годы правления Сталина шли массовые репрессии. В игре даже оправдание не защищает от следствия.',
  theme:'docket',symbol:'scales',bg:'#191818',ink:'#f7e8d1',accent:'#edb99d',paper:'#342c2b',text:'#e9dbcd'
 },
 khrushchev:{
  summary:'За ход',metric:'2 иска',
  trigger:'Юрист · от трёх игроков',
  rule:'Издержки только по одному делу. Следствие прерывает серию исков.',
  why:'В 1956 году Хрущёв выступил против культа личности. В игре политический спор стал двойным иском.',
  theme:'radio',symbol:'waves',bg:'#ffedcf',ink:'#091932',accent:'#b52510',paper:'#132746',text:'#fff1d3'
 },
 kirov:{
  summary:'Защита',metric:'СЗФО',
  trigger:'Северо-Запад · СЗФО',
  rule:'Соперники не могут ставить объекты в ваших городах СЗФО. Старые остаются.',
  why:'Киров возглавлял партийную организацию Ленинграда. Его опора на поле — города Северо-Запада.',
  theme:'bridge',symbol:'span',bg:'#003e40',ink:'#fff0cd',accent:'#ff9678',paper:'#f8e6bf',text:'#063841'
 }
};
// The paper ballot runs through all four eras, including occupied seats.
export const CANDIDATE_ORDER=Object.keys(NOMINATION_COPY);
