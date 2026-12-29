// City notes and projection keys, indexed by game cell. Sources are retained
// next to each story for editorial review. No external requests are needed.
export const notes = {
  1: { // Москва
    region:"RU-MOW", theme:"Часы с одной стрелкой",
    fact:"В XVII веке на Спасской башне время показывала неподвижная стрелка. Вращался сам циферблат.",
    source:"https://ar.culture.ru/ru/subject/krasnaya-ploshchad-vo-vtoroy-polovine-xvii-veka"
  },
  3: { // Воронеж
    region:"RU-VOR", theme:"Петровские верфи",
    fact:"В 1700 году здесь спустили на воду «Гото Предестинацию». Копия парусника стоит у Адмиралтейской площади.",
    source:"https://www.varyag-onego.ru/museum/3/"
  },
  5: { // Ярославль
    region:"RU-YAR", theme:"Сцена в амбаре",
    fact:"В 1750 году купеческий сын Фёдор Волков открыл театр в кожевенном амбаре.",
    source:"https://volkovteatr.ru/theatre/basic-information/"
  },
  7: { // Тюмень
    region:"RU-TYU", theme:"Сибирская лоза",
    fact:"В старой Тюмени виноград вьётся по окнам круглый год. Листья и гроздья на наличниках вырезаны из дерева.",
    source:"https://visittyumen.ru/places/derevyannoe-zodchestvo/"
  },
  9: { // Челябинск
    region:"RU-CHE", theme:"Караваны Урала",
    fact:"Когда-то купцы везли сюда товары на верблюдах. В 1782 году верблюд с поклажей попал на герб города.",
    source:"https://chelmuseum.ru/novosti/chelyabinskomu-verblyudu-240-let/"
  },
  11: { // Екатеринбург
    region:"RU-SVE", theme:"Рубль на вес",
    fact:"При Екатерине I здесь чеканили квадратные рубли. На каждый уходило больше полутора килограммов меди.",
    source:"https://ar.culture.ru/ru/subject/moneta-plata-moneta-pyat-kopeek"
  },
  13: { // Архангельск
    region:"RU-ARK", theme:"Гостиные дворы",
    fact:"В XVII веке в этих каменных палатах торговали заморские купцы. Сегодня в Гостиных дворах работает музей.",
    source:"https://museum.ru/museum/istoriko-arkhitekturnyy-kompleks-arkhangelskie-gostinye-dvory"
  },
  15: { // Санкт-Петербург
    region:"RU-SPE", theme:"Поющие мосты",
    fact:"В дни «Поющих мостов» крылья Дворцового моста поднимаются над Невой под звуки классической музыки.",
    source:"https://mostotrest-spb.ru/jubilees/dvorczovyj-most-175"
  },
  17: { // Калининград
    region:"RU-KGD", theme:"Солнечный камень",
    fact:"В башне у Верхнего озера хранится цельный кусок янтаря. Он весит 4 килограмма 280 граммов.",
    source:"https://ambermuseum.ru/about_museum/about_museum/"
  },
  19: { // Омск
    region:"RU-OMS", theme:"Над крышей театра",
    fact:"В 1987 году на крышу Омской драмы вернулся «Крылатый гений». Скульптуру воссоздали по старым снимкам.",
    source:"https://admomsk.ru/web/guest/city/walk"
  },
  21: { // Новосибирск
    region:"RU-NVS", theme:"Мост через Обь",
    fact:"Город вырос из посёлка строителей моста через Обь. Один пролёт теперь стоит в парке «Городское начало».",
    source:"https://www.novo-sibirsk.ru/about/history/1893-1914/"
  },
  23: { // Красноярск
    region:"RU-KYA", theme:"Тропа среди Столбов",
    fact:"У скал под Красноярском свои имена. От Деда тропа ведёт мимо Львиных ворот прямо к Перьям.",
    source:"https://kras-stolby.ru/posetitelyam/marshruty/priroda-velikij-skulptor-1/"
  },
  25: { // Улан-Удэ
    region:"RU-BU", theme:"В гостях у купца",
    fact:"В 1891 году в доме купцов Голдобиных гостил будущий Николай II. Теперь здесь музей истории Улан-Удэ.",
    source:"https://uumuseum.ru/about/history/"
  },
  27: { // Хабаровск
    region:"RU-KHA", theme:"Амур под лупой",
    fact:"На купюре в 5000 рублей с видом Хабаровска в рисунке дальнего берега Амура спрятаны тигры, медведи и рыбы.",
    source:"https://www.cbr.ru/cash_circulation/banknotes/5000rub/?tab.current=y1997"
  },
  29: { // Владивосток
    region:"RU-PRI", theme:"На Орлиную сопку",
    fact:"На Орлиную сопку ведут 368 ступеней. Вагончик фуникулёра взбирается туда за полторы минуты.",
    source:"https://visit-primorye.ru/what-to-do/funikulyor"
  },
  31: { // Махачкала
    region:"RU-DA", theme:"Огонь над Каспием",
    fact:"В 1852 году здесь зажгли первый маяк. Порт на этом берегу Каспия открыли лишь 18 лет спустя.",
    source:"https://mmport.ru/%D0%B8%D1%81%D1%82%D0%BE%D1%80%D0%B8%D1%8F/"
  },
  33: { // Грозный
    region:"RU-CE", theme:"Под куполом мечети",
    fact:"В мечети «Сердце Чечни» сияют 36 люстр. В очертаниях самой большой можно узнать Каабу в Мекке.",
    source:"https://chechentourism.ru/mechet-serdcze-chechni/"
  },
  35: { // Пятигорск
    region:"RU-STA", theme:"Музыка ветра",
    fact:"В XIX веке в беседке «Эолова арфа» над Пятигорском ветер перебирал струны сразу двух арф.",
    source:"https://www.pyatigorsk.online/tosee/eolova_arfa/"
  },
  37: { // Севастополь
    region:"UA-40", theme:"Античная сцена",
    fact:"В античном театре Херсонеса хор пел на круглой площадке, а актёры в роли богов выходили на крышу.",
    source:"https://old.chersonesos-sev.ru/?page_id=2280"
  },
  39: { // Ростов-на-Дону
    region:"RU-ROS", theme:"Донские родники",
    fact:"В Парамоновских складах зерно хранили в прохладе. По желобам сквозь здание текла родниковая вода.",
    source:"https://tourism.rostov-gorod.ru/upload/iblock/5f5/5f57389c91edb0a201ee681aa720bacf.pdf#page=60"
  },
  41: { // Волгоград
    region:"RU-VGG", theme:"Сарептская горчица",
    fact:"В Сарепте, на юге нынешнего Волгограда, построили первый в России завод горчичного масла.",
    source:"https://ar.culture.ru/ru/subject/reklama-pervaya-gorchichnaya-fabrika-s-g-voykina"
  },
  43: { // Самара
    region:"RU-SAM", theme:"Ракета у музея",
    fact:"У музея «Самара Космическая» стоит ракета «Союз-У». На ней 15 лет тренировались в Плесецке.",
    source:"https://ar.culture.ru/ru/museum/samara-kosmicheskaya"
  },
  45: { // Казань
    region:"RU-TA", theme:"Свитки зодчих",
    fact:"В Казанском кремле стоит памятник двум зодчим. На раскрытом свитке одного из них видна Спасская башня.",
    source:"https://visit-tatarstan.com/places/sightseeings/pamyatnik-zodchim-kazanskogo-kremlya/"
  },
  47: { // Нижний Новгород
    region:"RU-NIZ", theme:"Чайные торги",
    fact:"На ярмарке чай мерили цибиками. В такой обтянутый кожей ящик помещалось до двух пудов чая.",
    source:"https://www.yarmarka.ru/news/10-interesnykh-faktov-o-yarmarke/"
  },
};

export const districts = [
  {"id":"ЦФО","name":"Центральный","style":"--wash:#ca7560;--ink:#9e372b;--x:0%;--y:0%"},
  {"id":"СЗФО","name":"Северо-Западный","style":"--wash:#8ab5c4;--ink:#216580;--x:33.333333333333336%;--y:0%"},
  {"id":"ПФО","name":"Приволжский","style":"--wash:#b47f95;--ink:#83334a;--x:66.66666666666667%;--y:0%"},
  {"id":"ЮФО","name":"Южный","style":"--wash:#93ae70;--ink:#365d30;--x:100%;--y:0%"},
  {"id":"СКФО","name":"Северо-Кавказский","style":"--wash:#9386b5;--ink:#52346f;--x:0%;--y:100%"},
  {"id":"УФО","name":"Уральский","style":"--wash:#dfac57;--ink:#986020;--x:33.333333333333336%;--y:100%"},
  {"id":"СФО","name":"Сибирский","style":"--wash:#799cb5;--ink:#214b73;--x:66.66666666666667%;--y:100%"},
  {"id":"ДФО","name":"Дальневосточный","style":"--wash:#73a88e;--ink:#1c6350;--x:100%;--y:100%"}
];
