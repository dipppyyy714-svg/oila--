/* Оила — стартовые данные семейной книги.
   Подготовлены из oila-family-backup.json: текст, состав семьи и фотографии.
   Фотографии вынесены в public/assets/img/members/..., чтобы не раздувать JSON.
   Данные можно менять прямо на сайте (кнопка «Редактировать»); при сохранении на сервере
   новая загрузка фото сохраняется как data URL. */
(function (root, factory) {
  'use strict';
  var data = factory();
  if (typeof module === 'object' && module.exports) module.exports = data;
  if (root) root.OILA_DEFAULT_DATA = data;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this), function () {
  'use strict';

  return {
    "version": 1,
    "generations": {
      "1": "Старшее поколение",
      "2": "Родители",
      "3": "Дети"
    },
    "branches": {
      "yaqubovlar": {
        "id": "yaqubovlar",
        "name": "Yaqubovlar",
        "ruName": "Якубовы",
        "theme": "amber",
        "order": "Ветвь первая",
        "since": "1984",
        "location": "Ханка",
        "tagline": "Ветвь, где пахнет яблоками и тёплым хлебом",
        "description": "Дом Исмоил-бобо и Гульмира-буви — это большой двор, звонкий смех, пятничный плов и вечная борьба за место у окна. Здесь старших слушают, младших балуют, а гостей не отпускают без добавки.",
        "heroNote": "Дом, открытый для гостей",
        "motto": "«Где яблоня цветёт — там и дом ждёт»",
        "traditions": [
          {
            "title": "Пятничный плов",
            "text": "Каждую пятницу большой казан, восемь пар рук и один неизменный рецепт Исмоил-бобо."
          },
          {
            "title": "Яблоневый сад",
            "text": "В сентябре всей семьёй собираем урожай, а вечером печём шарлотку по рецепту Ойгуль-буви."
          },
          {
            "title": "Вечер без телефонов",
            "text": "По воскресеньям — настольные игры, чай с чабрецом и истории из старого альбома."
          }
        ],
        "members": [
          {
            "id": "yaqub-bobo",
            "name": "Исмоил-бобо",
            "fullName": "Исмоил Сафаевич Якубов",
            "role": "Основатель ветви",
            "relation": "дедушка",
            "generation": 1,
            "years": "67 лет",
            "born": "1959",
            "city": "Ханка",
            "bio": "Исмоил-бобо прожил большую жизнь и точно знает: самое ценное богатство — это люди, которые собираются за одним столом. Он посадил во дворе первый яблоневый сад, а сегодня учит внуков прививать деревья и правильно заваривать чай.\nКонтакт: 97-452-19-59",
            "quote": "Дерево держится корнями, а семья — памятью.",
            "facts": [
              {
                "label": "Любимое дело",
                "value": "Яблоневый сад"
              },
              {
                "label": "Фирменное блюдо",
                "value": "рыбные котлеты"
              },
              {
                "label": "Слабость",
                "value": "Внуки и крепкий чай"
              }
            ],
            "tags": [
              "Сад",
              "Рыбалка",
              "Наставник"
            ],
            "favorite": true,
            "photo": "assets/img/members/yaqubovlar/yaqub-bobo.jpg",
            "preset": "",
            "look": {
              "skin": "#dba981",
              "skinShade": "#bf8860",
              "hair": "#a39a90",
              "hairStyle": "short",
              "facialHair": "greyBeard",
              "glassesColor": "#a27034",
              "eyeColor": "#4b2e1f",
              "outfit": "#7f8d72",
              "outfitShade": "#5d6a54",
              "shirt": "#f4e7d3",
              "accent": "#e0ad5c",
              "accent2": "#e0ad5c",
              "headwear": "doppa",
              "headwearColor": "#b95432",
              "headwearDark": "#8b3a20",
              "headwearLight": "#d97b57",
              "palette": "amber",
              "female": false,
              "elder": true,
              "glasses": false,
              "earrings": false
            }
          },
          {
            "id": "oygul-buvi",
            "name": "Гульмира-Ана",
            "fullName": "Гульмира Якубова",
            "role": "Хранительница очага",
            "relation": "бабушка",
            "generation": 1,
            "years": "64 года",
            "born": "1962",
            "city": "Ханка",
            "bio": "Гульмира-ана — сердце дома. Она помнит дни рождения всех родственников, до последней соседки, и умеет одним взглядом понять, кому из внуков нужен совет, а кому — просто большая порция шарлотки.\nКонтакт: 97-456-57-02",
            "quote": "Счастье — это когда все дома и можно накрыть ещё один прибор.",
            "facts": [
              {
                "label": "Главный талант",
                "value": "Собирать всех вместе"
              },
              {
                "label": "Фирменный пирог",
                "value": "Шарлотка с корицей"
              },
              {
                "label": "Любимые цветы",
                "value": "Пионы и жасмин"
              }
            ],
            "tags": [
              "Уют",
              "Рецепты",
              "Сказки"
            ],
            "favorite": true,
            "photo": "assets/img/members/yaqubovlar/oygul-buvi.jpg",
            "preset": "",
            "look": {
              "skin": "#e6b68f",
              "skinShade": "#cb936c",
              "hair": "#b9b1a8",
              "hairStyle": "covered",
              "facialHair": "none",
              "glassesColor": "#6b4a2b",
              "eyeColor": "#4b2e1f",
              "outfit": "#b95432",
              "outfitShade": "#934023",
              "shirt": "#f6ead8",
              "accent": "#b95432",
              "accent2": "#e0ad5c",
              "headwear": "scarf",
              "headwearColor": "#f0e2cc",
              "headwearDark": "#d5be9e",
              "headwearLight": "#fcf4e8",
              "palette": "amber",
              "female": true,
              "elder": true,
              "glasses": false,
              "earrings": true
            }
          },
          {
            "id": "timur",
            "name": "Хушнуд-ага",
            "fullName": "Хушнуд Якубов",
            "role": "Глава большого дома",
            "relation": "папа",
            "generation": 2,
            "years": "42 года",
            "born": "1984",
            "city": "Ташкент",
            "bio": "Хушнуд — человек, который умеет починить всё: от скрипучей двери до старого радиоприёмника. Днём он инженер-строитель, а по выходным превращает двор в мастерскую, где под его руководством даже самые маленькие помощники чувствуют себя настоящими мастерами.\n\nКонтакт:99-202-20-50",
            "quote": "Главное — чтобы за столом было шумно, тесно и все были на месте.",
            "facts": [
              {
                "label": "Работа",
                "value": "Инженер-строитель"
              },
              {
                "label": "Хобби",
                "value": "Настольные игры"
              },
              {
                "label": "Тайный талант",
                "value": "Готовит лучший завтрак"
              }
            ],
            "tags": [
              "Мастер",
              "Горы",
              "Забота"
            ],
            "favorite": false,
            "photo": "assets/img/members/yaqubovlar/timur.jpg",
            "preset": "",
            "look": {
              "skin": "#e3b088",
              "skinShade": "#c8936b",
              "hair": "#2c201a",
              "hairStyle": "short",
              "facialHair": "beard",
              "glassesColor": "#6b4a2b",
              "eyeColor": "#4b2e1f",
              "outfit": "#768e6e",
              "outfitShade": "#576c50",
              "shirt": "#f3e7d4",
              "accent": "#d9a14a",
              "accent2": "#d9a14a",
              "headwear": "none",
              "headwearColor": "#b95432",
              "headwearDark": "#8f3d22",
              "headwearLight": "#f0c7a4",
              "palette": "amber",
              "female": false,
              "elder": false,
              "glasses": false,
              "earrings": false
            }
          },
          {
            "id": "malika",
            "name": "Нодира-биви",
            "fullName": "Нодира Юсупова",
            "role": "Душа дома",
            "relation": "мама",
            "generation": 2,
            "years": "41 год",
            "born": "1985",
            "city": "Ташкент",
            "bio": "Нодира работает бугалтером. Дома у неё всегда пахнет свежими цветами, на подоконнике стоят книги с закладками, а на кухне остывает чай, потому что кто-то непременно заглянул поговорить.\nКонтакт:99-271-17-01",
            "quote": "Красота семьи — в мелочах, которые замечают друг о друге.",
            "facts": [
              {
                "label": "Работа",
                "value": "Бугалтер"
              },
              {
                "label": "Гордость",
                "value": "Семейный фотоальбом"
              },
              {
                "label": "Любит",
                "value": "Пионы и долгие разговоры"
              }
            ],
            "tags": [
              "Книги",
              "Альбом",
              "Пионы"
            ],
            "favorite": false,
            "photo": "assets/img/members/yaqubovlar/malika.jpg",
            "preset": "",
            "look": {
              "skin": "#e9b992",
              "skinShade": "#cf9a73",
              "hair": "#2e2019",
              "hairStyle": "bob",
              "facialHair": "none",
              "glassesColor": "#6b4a2b",
              "eyeColor": "#4b2e1f",
              "outfit": "#bf5d3c",
              "outfitShade": "#9a4428",
              "shirt": "#f6ead8",
              "accent": "#e2b05c",
              "accent2": "#e2b05c",
              "headwear": "none",
              "headwearColor": "#b95432",
              "headwearDark": "#8f3d22",
              "headwearLight": "#f0c7a4",
              "palette": "amber",
              "female": true,
              "elder": false,
              "glasses": false,
              "earrings": true
            }
          },
          {
            "id": "aziz",
            "name": "Сафобой-ага",
            "fullName": "Сафобой Гуламович",
            "role": "Надежное плечо",
            "relation": "близкий человек",
            "generation": 2,
            "years": "42 года",
            "born": "1984",
            "city": "Ханка",
            "bio": "Сафобой — человек, у которого в багажнике, кажется, найдётся решение любой проблемы, а в запасе всегда есть пара свободных часов, чтобы выручить близких. Ему не нужно дважды объяснять, что случилось: он просто приезжает, спокойно во всём разбирается и оставляет после себя порядок и чувство, что всё под контролем.\nКонтакт: 94-314-46-55",
            "quote": "Главное — вовремя оказаться рядом с нужным инструментом (или советом)",
            "facts": [
              {
                "label": "Работа",
                "value": "Инжинер"
              },
              {
                "label": "Суперсила",
                "value": "отзывчивость"
              },
              {
                "label": "",
                "value": ""
              }
            ],
            "tags": [
              "Семья",
              "отзывчивость"
            ],
            "favorite": false,
            "photo": "assets/img/members/yaqubovlar/aziz.jpg",
            "preset": "man",
            "look": {
              "skin": "#e3b088",
              "skinShade": "#c8936b",
              "hair": "#2e211a",
              "hairStyle": "short",
              "facialHair": "moustache",
              "glassesColor": "#6b4a2b",
              "eyeColor": "#4b2e1f",
              "outfit": "#768e6e",
              "outfitShade": "#576c50",
              "shirt": "#f1e4d1",
              "accent": "#d9a14a",
              "accent2": "#d9a14a",
              "headwear": "none",
              "headwearColor": "#b95432",
              "headwearDark": "#8f3d22",
              "headwearLight": "#f0c7a4",
              "palette": "amber",
              "female": false,
              "elder": false,
              "glasses": false,
              "earrings": false
            }
          },
          {
            "id": "dilnoza",
            "name": "Манзура-амма",
            "fullName": "Манзура Якубова",
            "role": "человек-двигатель",
            "relation": "тетя",
            "generation": 2,
            "years": "41 год",
            "born": "1985",
            "city": "Ханка",
            "bio": "Манзура-настоящий семейный энерджайзер: кажется, в его сутках не 24 часа, а минимум 36. Он успевает закрыть десяток дел ещё до того, как остальные допьют утренний кофе, легко берётся за новые идеи и любую задачу доводит до результата.\n\nКонтакт: 94-315-46-55",
            "quote": "У меня в сутках 25 часов, просто я встаю на час раньше.",
            "facts": [
              {
                "label": "Работа",
                "value": "менеджер"
              },
              {
                "label": "Талант",
                "value": "Поднимать настроение"
              },
              {
                "label": "",
                "value": ""
              }
            ],
            "tags": [
              "Танцы",
              "Дела",
              "Солнце"
            ],
            "favorite": false,
            "photo": "assets/img/members/yaqubovlar/dilnoza.jpg",
            "preset": "woman",
            "look": {
              "skin": "#e9b992",
              "skinShade": "#cf9a73",
              "hair": "#33231b",
              "hairStyle": "long",
              "facialHair": "none",
              "glassesColor": "#6b4a2b",
              "eyeColor": "#4b2e1f",
              "outfit": "#bf5d3c",
              "outfitShade": "#9a4428",
              "shirt": "#f6ead8",
              "accent": "#e2b05c",
              "accent2": "#e2b05c",
              "headwear": "none",
              "headwearColor": "#b95432",
              "headwearDark": "#8f3d22",
              "headwearLight": "#f0c7a4",
              "palette": "amber",
              "female": true,
              "elder": false,
              "glasses": false,
              "earrings": true
            }
          },
          {
            "id": "member-mxtdbux4m7",
            "name": "Расул-ага",
            "fullName": "Расулбек",
            "role": "Надежное плечо",
            "relation": "близкий человек",
            "generation": 2,
            "years": "41 год",
            "born": "1985",
            "city": "Ханка",
            "bio": "Расулбек— человек, у которого в багажнике, кажется, найдётся решение любой проблемы, а в запасе всегда есть пара свободных часов, чтобы выручить близких. Ему не нужно дважды объяснять, что случилось: он просто приезжает, спокойно во всём разбирается и оставляет после себя порядок и чувство, что всё под контролем.\nКонтакт:99-561-01-65",
            "quote": "Главное — вовремя оказаться рядом с нужным инструментом (или советом)",
            "facts": [
              {
                "label": "Работа",
                "value": "архитектор-строитель"
              },
              {
                "label": "Суперсила",
                "value": "отзывчивость"
              },
              {
                "label": "",
                "value": ""
              }
            ],
            "tags": [
              "Семья",
              "отзывчивость"
            ],
            "favorite": false,
            "photo": "assets/img/members/yaqubovlar/member-mxtdbux4m7.jpg",
            "preset": "man",
            "look": {
              "skin": "#e3b088",
              "skinShade": "#c8936b",
              "hair": "#2e211a",
              "hairStyle": "short",
              "facialHair": "moustache",
              "glassesColor": "#6b4a2b",
              "eyeColor": "#4b2e1f",
              "outfit": "#768e6e",
              "outfitShade": "#576c50",
              "shirt": "#f1e4d1",
              "accent": "#d9a14a",
              "accent2": "#d9a14a",
              "headwear": "none",
              "headwearColor": "#b95432",
              "headwearDark": "#8f3d22",
              "headwearLight": "#f0c7a4",
              "palette": "amber",
              "female": false,
              "elder": false,
              "glasses": false,
              "earrings": false
            }
          },
          {
            "id": "member-mxtdbzm39p",
            "name": "Мухаё-амма",
            "fullName": "Мухаё Якубова",
            "role": "хранитель здоровья",
            "relation": "тетя",
            "generation": 2,
            "years": "39 лет",
            "born": "1987",
            "city": "Ханка",
            "bio": "Мухаё-наш главный семейный доктор, к которому первым делом звонят при любом чихе, температуре или непонятном анализе. Она всегда спокойно выслушает, расшифрует сложные медицинские термины на человеческий язык и подберёт лечение так, что становится легче уже от одного его (её) голоса.\nКонтакт:+998 99 016 48 52",
            "quote": "В нашей семье без моей аптечки никуда",
            "facts": [
              {
                "label": "Работа",
                "value": "Врач"
              },
              {
                "label": "Талант",
                "value": "Поднимать настроение"
              },
              {
                "label": "",
                "value": ""
              }
            ],
            "tags": [
              "Доктор",
              "опора"
            ],
            "favorite": false,
            "photo": "assets/img/members/yaqubovlar/member-mxtdbzm39p.jpg",
            "preset": "woman",
            "look": {
              "skin": "#e9b992",
              "skinShade": "#cf9a73",
              "hair": "#33231b",
              "hairStyle": "long",
              "facialHair": "none",
              "glassesColor": "#6b4a2b",
              "eyeColor": "#4b2e1f",
              "outfit": "#bf5d3c",
              "outfitShade": "#9a4428",
              "shirt": "#f6ead8",
              "accent": "#e2b05c",
              "accent2": "#e2b05c",
              "headwear": "none",
              "headwearColor": "#b95432",
              "headwearDark": "#8f3d22",
              "headwearLight": "#f0c7a4",
              "palette": "amber",
              "female": true,
              "elder": false,
              "glasses": false,
              "earrings": true
            }
          },
          {
            "id": "member-mxte15ul2w",
            "name": "Наргиза-амма",
            "fullName": "Наргиза Якубова",
            "role": "островок спокойствия",
            "relation": "тетя",
            "generation": 2,
            "years": "35 лет",
            "born": "1991",
            "city": "Ханка",
            "bio": "Наргиза-человек, рядом с которым сразу становится спокойнее, даже если день выдался непростым. она умеет выслушать без лишних нотаций, вовремя обнять или сказать пару точных слов, после которых любая проблема перестаёт казаться страшной.\nКонтакт: 99 961 06 23",
            "quote": "островок спокойствия",
            "facts": [
              {
                "label": "Работа",
                "value": "Учитель"
              },
              {
                "label": "Талант",
                "value": "вдохновлять"
              },
              {
                "label": "",
                "value": ""
              }
            ],
            "tags": [
              "поддержка",
              "тыл",
              "вдохновитель"
            ],
            "favorite": false,
            "photo": "assets/img/members/yaqubovlar/member-mxte15ul2w.jpg",
            "preset": "woman",
            "look": {
              "skin": "#e9b992",
              "skinShade": "#cf9a73",
              "hair": "#33231b",
              "hairStyle": "long",
              "facialHair": "none",
              "glassesColor": "#6b4a2b",
              "eyeColor": "#4b2e1f",
              "outfit": "#bf5d3c",
              "outfitShade": "#9a4428",
              "shirt": "#f6ead8",
              "accent": "#e2b05c",
              "accent2": "#e2b05c",
              "headwear": "none",
              "headwearColor": "#b95432",
              "headwearDark": "#8f3d22",
              "headwearLight": "#f0c7a4",
              "palette": "amber",
              "female": true,
              "elder": false,
              "glasses": false,
              "earrings": true
            }
          },
          {
            "id": "member-mxukzh544w",
            "name": "Исломбой",
            "fullName": "Исломбой Гулямов",
            "role": "старший брат",
            "relation": "родной человек",
            "generation": 3,
            "years": "19 лет",
            "born": "2007",
            "city": "Ташкент",
            "bio": "Исломбой-старший брат, за спиной которого всегда чувствуешь себя как за каменной стеной. Он может строго спросить за дело, но в любую сложную минуту первым окажется рядом, спокойно разберётся с проблемой и сделает всё, чтобы младшие ни о чём не переживали.\nконтакт: 94 070 46 55",
            "quote": "",
            "facts": [
              {
                "label": "Работа",
                "value": "Механик"
              },
              {
                "label": "Хобби",
                "value": "настольные игры"
              },
              {
                "label": "",
                "value": ""
              }
            ],
            "tags": [],
            "favorite": false,
            "photo": "assets/img/members/yaqubovlar/member-mxukzh544w.jpg",
            "preset": "boy",
            "look": {
              "skin": "#e5b38b",
              "skinShade": "#c9946c",
              "hair": "#2c1f18",
              "hairStyle": "wavy",
              "facialHair": "none",
              "glassesColor": "#6b4a2b",
              "eyeColor": "#4b2e1f",
              "outfit": "#c9a47a",
              "outfitShade": "#a58058",
              "shirt": "#f6ecd9",
              "accent": "#fff0d2",
              "accent2": "#fff0d2",
              "headwear": "none",
              "headwearColor": "#b95432",
              "headwearDark": "#8f3d22",
              "headwearLight": "#f0c7a4",
              "palette": "amber",
              "female": false,
              "elder": false,
              "glasses": false,
              "earrings": false
            }
          },
          {
            "id": "member-mxukzi4g9a",
            "name": "Дильнура",
            "fullName": "Дильнура Исмаилова",
            "role": "старшая сестра",
            "relation": "родной человек",
            "generation": 3,
            "years": "18 лет",
            "born": "2008",
            "city": "Нотингем",
            "bio": "Дильнура-старшая сестра, которая для младших всегда была чем-то средним между лучшей подругой и второй мамой. Ей можно доверить любой секрет без страха осуждения, она всегда поймёт с полуслова, накормит, утешит и найдёт нужные слова в любую минуту.\nконтакт: 90-019-70-55",
            "quote": "",
            "facts": [
              {
                "label": "Любимое дело",
                "value": "Готовить"
              },
              {
                "label": "Хобби",
                "value": "тренажерный зал"
              },
              {
                "label": "",
                "value": ""
              }
            ],
            "tags": [],
            "favorite": false,
            "photo": "assets/img/members/yaqubovlar/member-mxukzi4g9a.jpg",
            "preset": "girl",
            "look": {
              "skin": "#ecc09b",
              "skinShade": "#d29e78",
              "hair": "#33231b",
              "hairStyle": "braids",
              "facialHair": "none",
              "glassesColor": "#6b4a2b",
              "eyeColor": "#4b2e1f",
              "outfit": "#d89b3f",
              "outfitShade": "#b47b2b",
              "shirt": "#f7eddc",
              "accent": "#b95432",
              "accent2": "#b95432",
              "headwear": "none",
              "headwearColor": "#b95432",
              "headwearDark": "#8f3d22",
              "headwearLight": "#f0c7a4",
              "palette": "amber",
              "female": true,
              "elder": false,
              "glasses": false,
              "earrings": false
            }
          },
          {
            "id": "member-mxukziz4av",
            "name": "Сардарбек",
            "fullName": "Сардарбек Гулямов",
            "role": "старший брат",
            "relation": "родной человек",
            "generation": 3,
            "years": "16 лет",
            "born": "2010",
            "city": "Ханка",
            "bio": "Сардарбек-брат, с которым в доме никогда не бывает скучно или слишком серьёзно. У него всегда найдётся точная шутка, чтобы разрядить любую обстановку, а любая семейная встреча с его появлением сразу становится громче, теплее и веселее.\nконтакт: 97 600 46 55",
            "quote": "",
            "facts": [
              {
                "label": "Любимое дело",
                "value": "садоводство"
              },
              {
                "label": "Хобби",
                "value": "бокс"
              },
              {
                "label": "",
                "value": ""
              }
            ],
            "tags": [],
            "favorite": false,
            "photo": "assets/img/members/yaqubovlar/member-mxukziz4av.jpg",
            "preset": "boy",
            "look": {
              "skin": "#e5b38b",
              "skinShade": "#c9946c",
              "hair": "#2c1f18",
              "hairStyle": "wavy",
              "facialHair": "none",
              "glassesColor": "#6b4a2b",
              "eyeColor": "#4b2e1f",
              "outfit": "#c9a47a",
              "outfitShade": "#a58058",
              "shirt": "#f6ecd9",
              "accent": "#fff0d2",
              "accent2": "#fff0d2",
              "headwear": "none",
              "headwearColor": "#b95432",
              "headwearDark": "#8f3d22",
              "headwearLight": "#f0c7a4",
              "palette": "amber",
              "female": false,
              "elder": false,
              "glasses": false,
              "earrings": false
            }
          },
          {
            "id": "member-mxukzjomnm",
            "name": "Дилшодбек",
            "fullName": "Дилшодбек Исмаилов",
            "role": "старший брат",
            "relation": "родной человек",
            "generation": 3,
            "years": "15 лет",
            "born": "2011",
            "city": "Ташкент",
            "bio": "контакт 97 203 05 85",
            "quote": "",
            "facts": [
              {
                "label": "Любимое дело",
                "value": ""
              },
              {
                "label": "Хобби",
                "value": ""
              },
              {
                "label": "Суперсила",
                "value": ""
              }
            ],
            "tags": [],
            "favorite": false,
            "photo": "assets/img/members/yaqubovlar/member-mxukzjomnm.jpg",
            "preset": "boy",
            "look": {
              "skin": "#e5b38b",
              "skinShade": "#c9946c",
              "hair": "#2c1f18",
              "hairStyle": "wavy",
              "facialHair": "none",
              "glassesColor": "#6b4a2b",
              "eyeColor": "#4b2e1f",
              "outfit": "#c9a47a",
              "outfitShade": "#a58058",
              "shirt": "#f6ecd9",
              "accent": "#fff0d2",
              "accent2": "#fff0d2",
              "headwear": "none",
              "headwearColor": "#b95432",
              "headwearDark": "#8f3d22",
              "headwearLight": "#f0c7a4",
              "palette": "amber",
              "female": false,
              "elder": false,
              "glasses": false,
              "earrings": false
            }
          },
          {
            "id": "member-mxulabtjk8",
            "name": "Саидмухаммад",
            "fullName": "Саидмухаммад Шакиржанов",
            "role": "брат",
            "relation": "родной человек",
            "generation": 3,
            "years": "13 лет",
            "born": "2013",
            "city": "Ханка",
            "bio": "Саидмухаммад- младший брат и главный семейный антистресс, рядом с которым невозможно долго хмуриться. Он живёт легко, искренне радуется мелочам и обладает редким талантом: даже самые серьёзные взрослые рядом с ним начинают улыбаться.\nКонтакт 99 016 48 52",
            "quote": "",
            "facts": [
              {
                "label": "Любимое дело",
                "value": "мобильные игры"
              },
              {
                "label": "Хобби",
                "value": "футбол"
              },
              {
                "label": "",
                "value": ""
              }
            ],
            "tags": [],
            "favorite": false,
            "photo": "assets/img/members/yaqubovlar/member-mxulabtjk8.jpg",
            "preset": "boy",
            "look": {
              "skin": "#e5b38b",
              "skinShade": "#c9946c",
              "hair": "#2c1f18",
              "hairStyle": "wavy",
              "facialHair": "none",
              "glassesColor": "#6b4a2b",
              "eyeColor": "#4b2e1f",
              "outfit": "#c9a47a",
              "outfitShade": "#a58058",
              "shirt": "#f6ecd9",
              "accent": "#fff0d2",
              "accent2": "#fff0d2",
              "headwear": "none",
              "headwearColor": "#b95432",
              "headwearDark": "#8f3d22",
              "headwearLight": "#f0c7a4",
              "palette": "amber",
              "female": false,
              "elder": false,
              "glasses": false,
              "earrings": false
            }
          },
          {
            "id": "member-mxulr11qfd",
            "name": "Дилхушбек",
            "fullName": "Дилхушбек Шакиржанов",
            "role": "брат",
            "relation": "родной человек",
            "generation": 3,
            "years": "11 лет",
            "born": "2015",
            "city": "Ханка",
            "bio": "контакт  99 961 06 23",
            "quote": "",
            "facts": [
              {
                "label": "Любимое дело",
                "value": "футбол"
              },
              {
                "label": "",
                "value": ""
              },
              {
                "label": "",
                "value": ""
              }
            ],
            "tags": [],
            "favorite": false,
            "photo": "assets/img/members/yaqubovlar/member-mxulr11qfd.jpg",
            "preset": "boy",
            "look": {
              "skin": "#e5b38b",
              "skinShade": "#c9946c",
              "hair": "#2c1f18",
              "hairStyle": "wavy",
              "facialHair": "none",
              "glassesColor": "#6b4a2b",
              "eyeColor": "#4b2e1f",
              "outfit": "#c9a47a",
              "outfitShade": "#a58058",
              "shirt": "#f6ecd9",
              "accent": "#fff0d2",
              "accent2": "#fff0d2",
              "headwear": "none",
              "headwearColor": "#b95432",
              "headwearDark": "#8f3d22",
              "headwearLight": "#f0c7a4",
              "palette": "amber",
              "female": false,
              "elder": false,
              "glasses": false,
              "earrings": false
            }
          },
          {
            "id": "member-mxulv6oibl",
            "name": "Джаладдин",
            "fullName": "Джалаладдин Шакиржанов",
            "role": "брат",
            "relation": "родной человек",
            "generation": 3,
            "years": "9 лет",
            "born": "2017",
            "city": "Ханка",
            "bio": "",
            "quote": "",
            "facts": [
              {
                "label": "",
                "value": ""
              },
              {
                "label": "",
                "value": ""
              },
              {
                "label": "",
                "value": ""
              }
            ],
            "tags": [],
            "favorite": false,
            "photo": "assets/img/members/yaqubovlar/member-mxulv6oibl.jpg",
            "preset": "boy",
            "look": {
              "skin": "#e5b38b",
              "skinShade": "#c9946c",
              "hair": "#2c1f18",
              "hairStyle": "wavy",
              "facialHair": "none",
              "glassesColor": "#6b4a2b",
              "eyeColor": "#4b2e1f",
              "outfit": "#c9a47a",
              "outfitShade": "#a58058",
              "shirt": "#f6ecd9",
              "accent": "#fff0d2",
              "accent2": "#fff0d2",
              "headwear": "none",
              "headwearColor": "#b95432",
              "headwearDark": "#8f3d22",
              "headwearLight": "#f0c7a4",
              "palette": "amber",
              "female": false,
              "elder": false,
              "glasses": false,
              "earrings": false
            }
          },
          {
            "id": "member-mxum0xeo2n",
            "name": "Айжохон",
            "fullName": "Айжохон Исмаилова",
            "role": "сестра",
            "relation": "родной человек",
            "generation": 3,
            "years": "11 лет",
            "born": "2015",
            "city": "Ташкент",
            "bio": "контакт: 99 271 17 01",
            "quote": "",
            "facts": [
              {
                "label": "Любимое дело",
                "value": "рисование"
              },
              {
                "label": "",
                "value": ""
              },
              {
                "label": "",
                "value": ""
              }
            ],
            "tags": [],
            "favorite": false,
            "photo": "assets/img/members/yaqubovlar/member-mxum0xeo2n.jpg",
            "preset": "girl",
            "look": {
              "skin": "#ecc09b",
              "skinShade": "#d29e78",
              "hair": "#33231b",
              "hairStyle": "braids",
              "facialHair": "none",
              "glassesColor": "#6b4a2b",
              "eyeColor": "#4b2e1f",
              "outfit": "#d89b3f",
              "outfitShade": "#b47b2b",
              "shirt": "#f7eddc",
              "accent": "#b95432",
              "accent2": "#b95432",
              "headwear": "none",
              "headwearColor": "#b95432",
              "headwearDark": "#8f3d22",
              "headwearLight": "#f0c7a4",
              "palette": "amber",
              "female": true,
              "elder": false,
              "glasses": false,
              "earrings": false
            }
          },
          {
            "id": "member-mxum4qw3kg",
            "name": "Сухрабек",
            "fullName": "Сухрабек Гулямов",
            "role": "младший брат",
            "relation": "родной человек",
            "generation": 3,
            "years": "7 лет",
            "born": "2019",
            "city": "Ханка",
            "bio": "",
            "quote": "",
            "facts": [
              {
                "label": "Любимое дело",
                "value": ""
              },
              {
                "label": "Хобби",
                "value": ""
              },
              {
                "label": "Суперсила",
                "value": ""
              }
            ],
            "tags": [],
            "favorite": false,
            "photo": "assets/img/members/yaqubovlar/member-mxum4qw3kg.jpg",
            "preset": "boy",
            "look": {
              "skin": "#e5b38b",
              "skinShade": "#c9946c",
              "hair": "#2c1f18",
              "hairStyle": "wavy",
              "facialHair": "none",
              "glassesColor": "#6b4a2b",
              "eyeColor": "#4b2e1f",
              "outfit": "#c9a47a",
              "outfitShade": "#a58058",
              "shirt": "#f6ecd9",
              "accent": "#fff0d2",
              "accent2": "#fff0d2",
              "headwear": "none",
              "headwearColor": "#b95432",
              "headwearDark": "#8f3d22",
              "headwearLight": "#f0c7a4",
              "palette": "amber",
              "female": false,
              "elder": false,
              "glasses": false,
              "earrings": false
            }
          },
          {
            "id": "member-mxuma2l4h9",
            "name": "Алихан",
            "fullName": "Алихан Шакиржанов",
            "role": "младший брат",
            "relation": "родной человек",
            "generation": 3,
            "years": "4 года",
            "born": "2022",
            "city": "Ханка",
            "bio": "",
            "quote": "",
            "facts": [
              {
                "label": "Любимое дело",
                "value": ""
              },
              {
                "label": "Хобби",
                "value": ""
              },
              {
                "label": "Суперсила",
                "value": ""
              }
            ],
            "tags": [],
            "favorite": false,
            "photo": "assets/img/members/yaqubovlar/member-mxuma2l4h9.jpg",
            "preset": "boy",
            "look": {
              "skin": "#e5b38b",
              "skinShade": "#c9946c",
              "hair": "#2c1f18",
              "hairStyle": "wavy",
              "facialHair": "none",
              "glassesColor": "#6b4a2b",
              "eyeColor": "#4b2e1f",
              "outfit": "#c9a47a",
              "outfitShade": "#a58058",
              "shirt": "#f6ecd9",
              "accent": "#fff0d2",
              "accent2": "#fff0d2",
              "headwear": "none",
              "headwearColor": "#b95432",
              "headwearDark": "#8f3d22",
              "headwearLight": "#f0c7a4",
              "palette": "amber",
              "female": false,
              "elder": false,
              "glasses": false,
              "earrings": false
            }
          },
          {
            "id": "member-mxuma3e97s",
            "name": "Аиша",
            "fullName": "Аиша Исмаилова",
            "role": "младшая сестра",
            "relation": "родной человек",
            "generation": 3,
            "years": "2 года",
            "born": "2024",
            "city": "Ханка",
            "bio": "",
            "quote": "",
            "facts": [
              {
                "label": "Любимое дело",
                "value": ""
              },
              {
                "label": "Хобби",
                "value": ""
              },
              {
                "label": "Суперсила",
                "value": ""
              }
            ],
            "tags": [],
            "favorite": false,
            "photo": "assets/img/members/yaqubovlar/member-mxuma3e97s.jpg",
            "preset": "girl",
            "look": {
              "skin": "#ecc09b",
              "skinShade": "#d29e78",
              "hair": "#33231b",
              "hairStyle": "braids",
              "facialHair": "none",
              "glassesColor": "#6b4a2b",
              "eyeColor": "#4b2e1f",
              "outfit": "#d89b3f",
              "outfitShade": "#b47b2b",
              "shirt": "#f7eddc",
              "accent": "#b95432",
              "accent2": "#b95432",
              "headwear": "none",
              "headwearColor": "#b95432",
              "headwearDark": "#8f3d22",
              "headwearLight": "#f0c7a4",
              "palette": "amber",
              "female": true,
              "elder": false,
              "glasses": false,
              "earrings": false
            }
          }
        ]
      },
      "yusupovlar": {
        "id": "yusupovlar",
        "name": "Yusupovlar",
        "ruName": "Юсуповы",
        "theme": "teal",
        "order": "Ветвь вторая",
        "since": "1979",
        "location": "Ургенч",
        "tagline": "Ветвь, где считают звёзды и хранят семейные легенды",
        "description": "В доме Отобой-бобо и Зульфии-буви всегда пахнет свежими лепёшками и чаем с чабрецом. Здесь любят шахматы, розы, долгие разговоры и уверены: любая задача решается, если собраться всей семьёй.",
        "heroNote": "Дом, где всё по любви",
        "motto": "«Доброе слово и тёплый хлеб сильнее любого ветра»",
        "traditions": [
          {
            "title": "Воскресные лепёшки",
            "text": "Зульфия-буви встаёт раньше всех, а остальные по очереди помогают раскатывать тесто."
          },
          {
            "title": "Шахматный турнир",
            "text": "Раз в месяц Отобой-бобо устраивает турнир: взрослые против детей, без поддавков."
          },
          {
            "title": "",
            "text": ""
          }
        ],
        "members": [
          {
            "id": "yusup-bobo",
            "name": "Отобой-бобо",
            "fullName": "Юсупов Отобой",
            "role": "Основатель ветви",
            "relation": "дедушка",
            "generation": 1,
            "years": "",
            "born": "",
            "city": "Ургенч",
            "bio": "Отобой-бобо -человек, с которого начинается история нашей большой семьи, её главный фундамент и авторитет. Он немногословен, но каждое его слово имеет вес: за одним советом дедушки скрывается целая жизнь, мудрость и искренняя забота о каждом из нас.\nКонтакт: 97 211 38 02",
            "quote": "В шахматах и в жизни важнее всего вовремя уступить место следующему.",
            "facts": [
              {
                "label": "",
                "value": ""
              },
              {
                "label": "Хобби",
                "value": "Шахматы"
              },
              {
                "label": "Привычка",
                "value": "Вести летопись семьи"
              }
            ],
            "tags": [
              "Шахматы",
              "Летопись",
              "Мудрость"
            ],
            "favorite": false,
            "photo": "assets/img/members/yusupovlar/yusup-bobo.jpg",
            "preset": "",
            "look": {
              "skin": "#dba981",
              "skinShade": "#bf8860",
              "hair": "#b3aca2",
              "hairStyle": "short",
              "facialHair": "greyBeard",
              "glassesColor": "#b07a35",
              "eyeColor": "#4b2e1f",
              "outfit": "#77847c",
              "outfitShade": "#59665f",
              "shirt": "#f2e7d5",
              "accent": "#d9a14a",
              "accent2": "#d9a14a",
              "headwear": "doppa",
              "headwearColor": "#1f6f6a",
              "headwearDark": "#15534f",
              "headwearLight": "#4c9791",
              "palette": "teal",
              "female": false,
              "elder": true,
              "glasses": true,
              "earrings": false
            }
          },
          {
            "id": "zulfiya-buvi",
            "name": "Зульфия-буви",
            "fullName": "Зульфия Юсупова",
            "role": "Хранительница традиций",
            "relation": "бабушка",
            "generation": 1,
            "years": "",
            "born": "",
            "city": "Ургенч",
            "bio": "Зульфия-буви - человек, вокруг которого собирается вся семья: стоит только переступить порог её дома, как на столе уже появляется горячий чай и любимые угощения. В её руках любое дело спорится с особой любовью, а одного её тёплого взгляда и доброго слова хватает, чтобы на душе сразу стало светло и спокойно.\nконтакт:97 451 00 13",
            "quote": "Тёплый хлеб и добрая песня лечат любую усталость.",
            "facts": [
              {
                "label": "",
                "value": ""
              },
              {
                "label": "Сад",
                "value": "24 сорта роз"
              },
              {
                "label": "Традиция",
                "value": "Воскресные лепёшки"
              }
            ],
            "tags": [
              "Розы",
              "Лепёшки",
              "Забота"
            ],
            "favorite": false,
            "photo": "assets/img/members/yusupovlar/zulfiya-buvi.jpg",
            "preset": "",
            "look": {
              "skin": "#e6b68f",
              "skinShade": "#cb936c",
              "hair": "#b9b1a8",
              "hairStyle": "covered",
              "facialHair": "none",
              "glassesColor": "#6b4a2b",
              "eyeColor": "#4b2e1f",
              "outfit": "#1f6f6a",
              "outfitShade": "#164f4b",
              "shirt": "#f3e8d6",
              "accent": "#e0ad5c",
              "accent2": "#e0ad5c",
              "headwear": "scarf",
              "headwearColor": "#2f7d77",
              "headwearDark": "#1e5d58",
              "headwearLight": "#58a39d",
              "palette": "teal",
              "female": true,
              "elder": true,
              "glasses": false,
              "earrings": true
            }
          },
          {
            "id": "rustam",
            "name": "Умирбек-ага",
            "fullName": "Умирбек Юсупов",
            "role": "Хозяин двора",
            "relation": "папа",
            "generation": 2,
            "years": "47 лет",
            "born": "1979",
            "city": "Ургенч",
            "bio": "Умирбек-дядя, с которым всегда можно поговорить на равных и от души посмеяться. На любом семейном празднике он моментально становится центром притяжения: в запасе у него всегда найдётся пара метких шуток, интересная история из жизни и добрый совет без лишних нотаций.\nконтакт:93 286 07 00",
            "quote": "Настоящий дом начинается не с фундамента, а с порога, куда хочется возвращаться.",
            "facts": [
              {
                "label": "Работа",
                "value": "зам-хаким"
              },
              {
                "label": "Хобби",
                "value": "Рыбалка на рассвете"
              },
              {
                "label": "Мечта",
                "value": "Дом у озера"
              }
            ],
            "tags": [
              "Мастер",
              "Рыбалка",
              "Дорога"
            ],
            "favorite": false,
            "photo": "assets/img/members/yusupovlar/rustam.jpg",
            "preset": "",
            "look": {
              "skin": "#e3b088",
              "skinShade": "#c8936b",
              "hair": "#2a1f19",
              "hairStyle": "short",
              "facialHair": "moustache",
              "glassesColor": "#6b4a2b",
              "eyeColor": "#4b2e1f",
              "outfit": "#246c67",
              "outfitShade": "#174b47",
              "shirt": "#f1e5d2",
              "accent": "#d9a14a",
              "accent2": "#d9a14a",
              "headwear": "none",
              "headwearColor": "#b95432",
              "headwearDark": "#8f3d22",
              "headwearLight": "#f0c7a4",
              "palette": "teal",
              "female": false,
              "elder": false,
              "glasses": false,
              "earrings": false
            }
          },
          {
            "id": "nilufar",
            "name": "Лобар-биви",
            "fullName": "Лобар Юсупова",
            "role": "Вдохновительница",
            "relation": "мама",
            "generation": 2,
            "years": "",
            "born": "",
            "city": "Самарканд",
            "bio": "Лобар—человек редкой чуткости, для которого забота о близких стала настоящим призванием. Она одинаково виртуозно создаёт в доме атмосферу праздника и возвращает всем лёгкость и силы своими волшебными руками, оставаясь для всей семьи образцом нежности, такта и доброты.\nКонтакт 97 451 51 01",
            "quote": "Уют — это когда каждая вещь в доме помнит чьи-то руки.",
            "facts": [
              {
                "label": "Работа",
                "value": "Доктор"
              },
              {
                "label": "Умеет",
                "value": "Вышивать сузани"
              },
              {
                "label": "Любит",
                "value": "Утренний кофе с корицей"
              }
            ],
            "tags": [
              "Дизайн",
              "Сузани",
              "Творчество"
            ],
            "favorite": false,
            "photo": "assets/img/members/yusupovlar/nilufar.jpg",
            "preset": "",
            "look": {
              "skin": "#e9b992",
              "skinShade": "#cf9a73",
              "hair": "#30221b",
              "hairStyle": "bob",
              "facialHair": "none",
              "glassesColor": "#6b4a2b",
              "eyeColor": "#4b2e1f",
              "outfit": "#3c8a84",
              "outfitShade": "#28635e",
              "shirt": "#f5ead9",
              "accent": "#e2b05c",
              "accent2": "#e2b05c",
              "headwear": "none",
              "headwearColor": "#b95432",
              "headwearDark": "#8f3d22",
              "headwearLight": "#f0c7a4",
              "palette": "teal",
              "female": true,
              "elder": false,
              "glasses": false,
              "earrings": true
            }
          },
          {
            "id": "kamila",
            "name": "Лола",
            "fullName": "Лола Отобаева",
            "role": "старшая сестра",
            "relation": "дочь",
            "generation": 3,
            "years": "23 года",
            "born": "2003",
            "city": "Ургенч",
            "bio": "Лола-старшая сестра, которая приносит в семью особую энергию, вкус и лёгкость. Она первой узнаёт обо всём новом, умеет превратить обычный день в маленький праздник и всегда подскажет так, что после разговора с ней сразу вырастают крылья.\nКонтакт @umrbekovna_0_3",
            "quote": "Мелодия — это тоже семейная память, только её можно напеть.",
            "facts": [
              {
                "label": "Учёба",
                "value": "Медсестра"
              },
              {
                "label": "Музыка",
                "value": "Фортепиано и свои песни"
              },
              {
                "label": "Традиция",
                "value": "Песня у костра"
              }
            ],
            "tags": [
              "Музыка",
              "Кино",
              "Слова"
            ],
            "favorite": false,
            "photo": "assets/img/members/yusupovlar/kamila.jpg",
            "preset": "girl",
            "look": {
              "skin": "#ecc09b",
              "skinShade": "#d29e78",
              "hair": "#33231b",
              "hairStyle": "braids",
              "facialHair": "none",
              "glassesColor": "#6b4a2b",
              "eyeColor": "#4b2e1f",
              "outfit": "#3a8a84",
              "outfitShade": "#25625e",
              "shirt": "#f7eddc",
              "accent": "#e8bf78",
              "accent2": "#b95432",
              "headwear": "none",
              "headwearColor": "#b95432",
              "headwearDark": "#8f3d22",
              "headwearLight": "#f0c7a4",
              "palette": "teal",
              "female": true,
              "elder": false,
              "glasses": false,
              "earrings": false
            }
          },
          {
            "id": "daniyar",
            "name": "Улугбек",
            "fullName": "Улегбек Отобаев",
            "role": "старший брат",
            "relation": "сын",
            "generation": 3,
            "years": "24 года",
            "born": "2002",
            "city": "Ташкент",
            "bio": "Улегбек-старший брат с холодным умом и тёплым сердцем, который умеет найти выход даже из самой запутанной ситуации. Пока остальные только обсуждают проблему, он уже спокойно раскладывает всё по полочкам и предлагает решение, после которого всем становится легче.\nКонтакт  93 093 33 66",
            "quote": "Если что-то сломалось — это просто ещё не изобретённая возможность.",
            "facts": [
              {
                "label": "Работа",
                "value": "Банкир"
              },
              {
                "label": "",
                "value": ""
              },
              {
                "label": "",
                "value": ""
              }
            ],
            "tags": [],
            "favorite": false,
            "photo": "assets/img/members/yusupovlar/daniyar.jpg",
            "preset": "",
            "look": {
              "skin": "#e5b38b",
              "skinShade": "#c9946c",
              "hair": "#2b1f18",
              "hairStyle": "short",
              "facialHair": "none",
              "glassesColor": "#2f5f5b",
              "eyeColor": "#4b2e1f",
              "outfit": "#2f7d77",
              "outfitShade": "#205853",
              "shirt": "#f5ead8",
              "accent": "#e8bf78",
              "accent2": "#e8bf78",
              "headwear": "none",
              "headwearColor": "#b95432",
              "headwearDark": "#8f3d22",
              "headwearLight": "#f0c7a4",
              "palette": "teal",
              "female": false,
              "elder": false,
              "glasses": true,
              "earrings": false
            }
          },
          {
            "id": "member-mxvq8yu2nx",
            "name": "Умарбек",
            "fullName": "Умарбек Отобаев",
            "role": "старший брат",
            "relation": "родной человек",
            "generation": 3,
            "years": "",
            "born": "",
            "city": "Самарканд",
            "bio": "Умарбек-старший брат, которого невозможно представить без фирменной тёплой улыбки: стоит ему появиться на пороге, как в доме сразу становится светлее. Он умеет поддержать без лишних нравоучений, всегда встречает родных с открытым сердцем и легко превращает любой обычный вечер в душевную встречу.\nКонтакт 99 865 70 77",
            "quote": "",
            "facts": [
              {
                "label": "Хобби",
                "value": "тренажерный зал"
              },
              {
                "label": "",
                "value": ""
              },
              {
                "label": "",
                "value": ""
              }
            ],
            "tags": [],
            "favorite": false,
            "photo": "assets/img/members/yusupovlar/member-mxvq8yu2nx.jpg",
            "preset": "boy",
            "look": {
              "skin": "#e5b38b",
              "skinShade": "#c9946c",
              "hair": "#2c1f18",
              "hairStyle": "wavy",
              "facialHair": "none",
              "glassesColor": "#6b4a2b",
              "eyeColor": "#4b2e1f",
              "outfit": "#2f7d77",
              "outfitShade": "#205853",
              "shirt": "#f6ecd9",
              "accent": "#fff0d2",
              "accent2": "#fff0d2",
              "headwear": "none",
              "headwearColor": "#b95432",
              "headwearDark": "#8f3d22",
              "headwearLight": "#f0c7a4",
              "palette": "teal",
              "female": false,
              "elder": false,
              "glasses": false,
              "earrings": false
            }
          },
          {
            "id": "member-mxvq9jjeg1",
            "name": "Наргиза-амма",
            "fullName": "Наргиза Юсупова",
            "role": "человек-двигатель",
            "relation": "тетя",
            "generation": 2,
            "years": "44 года",
            "born": "1982",
            "city": "Ургенч",
            "bio": "Наргиза-настоящий семейный энерджайзер: кажется, в его сутках не 24 часа, а минимум 36. Он успевает закрыть десяток дел ещё до того, как остальные допьют утренний кофе, легко берётся за новые идеи и любую задачу доводит до результата.\nКонтакт 90 713 67 47",
            "quote": "",
            "facts": [
              {
                "label": "",
                "value": ""
              },
              {
                "label": "",
                "value": ""
              },
              {
                "label": "",
                "value": ""
              }
            ],
            "tags": [],
            "favorite": false,
            "photo": "assets/img/members/yusupovlar/member-mxvq9jjeg1.jpg",
            "preset": "woman",
            "look": {
              "skin": "#e9b992",
              "skinShade": "#cf9a73",
              "hair": "#33231b",
              "hairStyle": "long",
              "facialHair": "none",
              "glassesColor": "#6b4a2b",
              "eyeColor": "#4b2e1f",
              "outfit": "#3c8a84",
              "outfitShade": "#28635e",
              "shirt": "#f6ead8",
              "accent": "#e2b05c",
              "accent2": "#e2b05c",
              "headwear": "none",
              "headwearColor": "#b95432",
              "headwearDark": "#8f3d22",
              "headwearLight": "#f0c7a4",
              "palette": "teal",
              "female": true,
              "elder": false,
              "glasses": false,
              "earrings": true
            }
          },
          {
            "id": "member-mxvq9u81no",
            "name": "Нодира-амма",
            "fullName": "Нодира Юсупова",
            "role": "островок спокойствия",
            "relation": "тетя",
            "generation": 2,
            "years": "41 год",
            "born": "1985",
            "city": "Ташкент",
            "bio": "Нодира работает бугалтером. Дома у неё всегда пахнет свежими цветами, на подоконнике стоят книги с закладками, а на кухне остывает чай, потому что кто-то непременно заглянул поговорить.\nКонтакт:99-271-17-01",
            "quote": "",
            "facts": [
              {
                "label": "Любимое дело",
                "value": ""
              },
              {
                "label": "Хобби",
                "value": ""
              },
              {
                "label": "Суперсила",
                "value": ""
              }
            ],
            "tags": [],
            "favorite": false,
            "photo": "assets/img/members/yusupovlar/member-mxvq9u81no.jpg",
            "preset": "woman",
            "look": {
              "skin": "#e9b992",
              "skinShade": "#cf9a73",
              "hair": "#33231b",
              "hairStyle": "long",
              "facialHair": "none",
              "glassesColor": "#6b4a2b",
              "eyeColor": "#4b2e1f",
              "outfit": "#3c8a84",
              "outfitShade": "#28635e",
              "shirt": "#f6ead8",
              "accent": "#e2b05c",
              "accent2": "#e2b05c",
              "headwear": "none",
              "headwearColor": "#b95432",
              "headwearDark": "#8f3d22",
              "headwearLight": "#f0c7a4",
              "palette": "teal",
              "female": true,
              "elder": false,
              "glasses": false,
              "earrings": true
            }
          },
          {
            "id": "member-mxvqankj1w",
            "name": "Дильнура",
            "fullName": "Дильнура Исмоилова",
            "role": "старшая сестра",
            "relation": "родной человек",
            "generation": 3,
            "years": "18 лет",
            "born": "2008",
            "city": "Нотингем",
            "bio": "Дильнура-старшая сестра, которая для младших всегда была чем-то средним между лучшей подругой и второй мамой. Ей можно доверить любой секрет без страха осуждения, она всегда поймёт с полуслова, накормит, утешит и найдёт нужные слова в любую минуту.\nконтакт: 90-019-70-55",
            "quote": "",
            "facts": [
              {
                "label": "Любимое дело",
                "value": ""
              },
              {
                "label": "Хобби",
                "value": ""
              },
              {
                "label": "Суперсила",
                "value": ""
              }
            ],
            "tags": [],
            "favorite": false,
            "photo": "assets/img/members/yusupovlar/member-mxvqankj1w.jpg",
            "preset": "girl",
            "look": {
              "skin": "#ecc09b",
              "skinShade": "#d29e78",
              "hair": "#33231b",
              "hairStyle": "braids",
              "facialHair": "none",
              "glassesColor": "#6b4a2b",
              "eyeColor": "#4b2e1f",
              "outfit": "#3a8a84",
              "outfitShade": "#25625e",
              "shirt": "#f7eddc",
              "accent": "#e8bf78",
              "accent2": "#b95432",
              "headwear": "none",
              "headwearColor": "#b95432",
              "headwearDark": "#8f3d22",
              "headwearLight": "#f0c7a4",
              "palette": "teal",
              "female": true,
              "elder": false,
              "glasses": false,
              "earrings": false
            }
          },
          {
            "id": "member-mxvqb7y4fm",
            "name": "Шахзода",
            "fullName": "Шахзода",
            "role": "старшая сестра",
            "relation": "родной человек",
            "generation": 3,
            "years": "23 года",
            "born": "2005",
            "city": "Казань",
            "bio": "Шахзода- старшая сестра, которая приносит в дом особую лёгкость, смех и ощущение праздника. У неё удивительный талант замечать красивое в самых простых мелочах, находить общий язык с каждым — от самых младших до старших — и превращать любую семейную встречу в тёплое воспоминание.\nКонтакт",
            "quote": "",
            "facts": [
              {
                "label": "Любимое дело",
                "value": ""
              },
              {
                "label": "Хобби",
                "value": ""
              },
              {
                "label": "Суперсила",
                "value": ""
              }
            ],
            "tags": [],
            "favorite": false,
            "photo": "assets/img/members/yusupovlar/member-mxvqb7y4fm.jpg",
            "preset": "woman",
            "look": {
              "skin": "#e9b992",
              "skinShade": "#cf9a73",
              "hair": "#33231b",
              "hairStyle": "long",
              "facialHair": "none",
              "glassesColor": "#6b4a2b",
              "eyeColor": "#4b2e1f",
              "outfit": "#3c8a84",
              "outfitShade": "#28635e",
              "shirt": "#f6ead8",
              "accent": "#e2b05c",
              "accent2": "#e2b05c",
              "headwear": "none",
              "headwearColor": "#b95432",
              "headwearDark": "#8f3d22",
              "headwearLight": "#f0c7a4",
              "palette": "teal",
              "female": true,
              "elder": false,
              "glasses": false,
              "earrings": true
            }
          },
          {
            "id": "member-mxvqbxc8nc",
            "name": "Асал",
            "fullName": "Асал",
            "role": "старшая сестра",
            "relation": "родной человек",
            "generation": 3,
            "years": "21 год",
            "born": "2005",
            "city": "Ургенч",
            "bio": "Асал-старшая сестра, в доме которой всегда пахнет свежей выпечкой, чаем и настоящим семейным уютом. Она умеет принять так, что каждый чувствует себя самым дорогим гостем, никогда не отпустит без тёплого слова и щедрого гостинца и вкладывает душу во всё, к чему прикасается.\nКонтакт @umrbekovna_5",
            "quote": "",
            "facts": [
              {
                "label": "Любимое дело",
                "value": ""
              },
              {
                "label": "Хобби",
                "value": ""
              },
              {
                "label": "Суперсила",
                "value": ""
              }
            ],
            "tags": [],
            "favorite": false,
            "photo": "assets/img/members/yusupovlar/member-mxvqbxc8nc.jpg",
            "preset": "girl",
            "look": {
              "skin": "#ecc09b",
              "skinShade": "#d29e78",
              "hair": "#33231b",
              "hairStyle": "braids",
              "facialHair": "none",
              "glassesColor": "#6b4a2b",
              "eyeColor": "#4b2e1f",
              "outfit": "#3a8a84",
              "outfitShade": "#25625e",
              "shirt": "#f7eddc",
              "accent": "#e8bf78",
              "accent2": "#b95432",
              "headwear": "none",
              "headwearColor": "#b95432",
              "headwearDark": "#8f3d22",
              "headwearLight": "#f0c7a4",
              "palette": "teal",
              "female": true,
              "elder": false,
              "glasses": false,
              "earrings": false
            }
          },
          {
            "id": "member-mxvqcbi12n",
            "name": "Дилшодбек",
            "fullName": "Дилшодбек Исмоилов",
            "role": "брат",
            "relation": "родной человек",
            "generation": 3,
            "years": "15 лет",
            "born": "2011",
            "city": "Самарканд",
            "bio": "контакт 97 203 05 85",
            "quote": "",
            "facts": [
              {
                "label": "Любимое дело",
                "value": ""
              },
              {
                "label": "Хобби",
                "value": ""
              },
              {
                "label": "Суперсила",
                "value": ""
              }
            ],
            "tags": [],
            "favorite": false,
            "photo": "assets/img/members/yusupovlar/member-mxvqcbi12n.jpg",
            "preset": "boy",
            "look": {
              "skin": "#e5b38b",
              "skinShade": "#c9946c",
              "hair": "#2c1f18",
              "hairStyle": "wavy",
              "facialHair": "none",
              "glassesColor": "#6b4a2b",
              "eyeColor": "#4b2e1f",
              "outfit": "#2f7d77",
              "outfitShade": "#205853",
              "shirt": "#f6ecd9",
              "accent": "#fff0d2",
              "accent2": "#fff0d2",
              "headwear": "none",
              "headwearColor": "#b95432",
              "headwearDark": "#8f3d22",
              "headwearLight": "#f0c7a4",
              "palette": "teal",
              "female": false,
              "elder": false,
              "glasses": false,
              "earrings": false
            }
          },
          {
            "id": "member-mxvqd2x9it",
            "name": "Усман",
            "fullName": "Усман Отобаев",
            "role": "брат",
            "relation": "родной человек",
            "generation": 3,
            "years": "12 лет",
            "born": "2014",
            "city": "Ургенч",
            "bio": "контакт @Usmontopk",
            "quote": "",
            "facts": [
              {
                "label": "Любимое дело",
                "value": ""
              },
              {
                "label": "Хобби",
                "value": ""
              },
              {
                "label": "Суперсила",
                "value": ""
              }
            ],
            "tags": [],
            "favorite": false,
            "photo": "assets/img/members/yusupovlar/member-mxvqd2x9it.jpg",
            "preset": "boy",
            "look": {
              "skin": "#e5b38b",
              "skinShade": "#c9946c",
              "hair": "#2c1f18",
              "hairStyle": "wavy",
              "facialHair": "none",
              "glassesColor": "#6b4a2b",
              "eyeColor": "#4b2e1f",
              "outfit": "#2f7d77",
              "outfitShade": "#205853",
              "shirt": "#f6ecd9",
              "accent": "#fff0d2",
              "accent2": "#fff0d2",
              "headwear": "none",
              "headwearColor": "#b95432",
              "headwearDark": "#8f3d22",
              "headwearLight": "#f0c7a4",
              "palette": "teal",
              "female": false,
              "elder": false,
              "glasses": false,
              "earrings": false
            }
          },
          {
            "id": "member-mxvqddt7ke",
            "name": "Откир",
            "fullName": "Откир Отобаев",
            "role": "младший брат",
            "relation": "родной человек",
            "generation": 3,
            "years": "10 лет",
            "born": "2016",
            "city": "ургенч",
            "bio": "",
            "quote": "",
            "facts": [
              {
                "label": "Любимое дело",
                "value": ""
              },
              {
                "label": "Хобби",
                "value": ""
              },
              {
                "label": "Суперсила",
                "value": ""
              }
            ],
            "tags": [],
            "favorite": false,
            "photo": "assets/img/members/yusupovlar/member-mxvqddt7ke.jpg",
            "preset": "boy",
            "look": {
              "skin": "#e5b38b",
              "skinShade": "#c9946c",
              "hair": "#2c1f18",
              "hairStyle": "wavy",
              "facialHair": "none",
              "glassesColor": "#6b4a2b",
              "eyeColor": "#4b2e1f",
              "outfit": "#2f7d77",
              "outfitShade": "#205853",
              "shirt": "#f6ecd9",
              "accent": "#fff0d2",
              "accent2": "#fff0d2",
              "headwear": "none",
              "headwearColor": "#b95432",
              "headwearDark": "#8f3d22",
              "headwearLight": "#f0c7a4",
              "palette": "teal",
              "female": false,
              "elder": false,
              "glasses": false,
              "earrings": false
            }
          },
          {
            "id": "member-mxvqduqr9q",
            "name": "Бибихоним",
            "fullName": "Бибихоним",
            "role": "младшая сестра",
            "relation": "родной человек",
            "generation": 3,
            "years": "2019",
            "born": "7 лет",
            "city": "Ургенч",
            "bio": "",
            "quote": "",
            "facts": [
              {
                "label": "Любимое дело",
                "value": ""
              },
              {
                "label": "Хобби",
                "value": ""
              },
              {
                "label": "Суперсила",
                "value": ""
              }
            ],
            "tags": [],
            "favorite": false,
            "photo": "assets/img/members/yusupovlar/member-mxvqduqr9q.jpg",
            "preset": "woman",
            "look": {
              "skin": "#e9b992",
              "skinShade": "#cf9a73",
              "hair": "#33231b",
              "hairStyle": "long",
              "facialHair": "none",
              "glassesColor": "#6b4a2b",
              "eyeColor": "#4b2e1f",
              "outfit": "#3c8a84",
              "outfitShade": "#28635e",
              "shirt": "#f6ead8",
              "accent": "#e2b05c",
              "accent2": "#e2b05c",
              "headwear": "none",
              "headwearColor": "#b95432",
              "headwearDark": "#8f3d22",
              "headwearLight": "#f0c7a4",
              "palette": "teal",
              "female": true,
              "elder": false,
              "glasses": false,
              "earrings": true
            }
          },
          {
            "id": "member-mxvqeho5m0",
            "name": "Айжохон",
            "fullName": "Айжохон Исмоилова",
            "role": "младшая сестра",
            "relation": "родной человек",
            "generation": 3,
            "years": "11 лет",
            "born": "2015",
            "city": "Самарканд",
            "bio": "",
            "quote": "",
            "facts": [
              {
                "label": "Любимое дело",
                "value": ""
              },
              {
                "label": "Хобби",
                "value": ""
              },
              {
                "label": "Суперсила",
                "value": ""
              }
            ],
            "tags": [],
            "favorite": false,
            "photo": "assets/img/members/yusupovlar/member-mxvqeho5m0.jpg",
            "preset": "girl",
            "look": {
              "skin": "#ecc09b",
              "skinShade": "#d29e78",
              "hair": "#33231b",
              "hairStyle": "braids",
              "facialHair": "none",
              "glassesColor": "#6b4a2b",
              "eyeColor": "#4b2e1f",
              "outfit": "#3a8a84",
              "outfitShade": "#25625e",
              "shirt": "#f7eddc",
              "accent": "#e8bf78",
              "accent2": "#b95432",
              "headwear": "none",
              "headwearColor": "#b95432",
              "headwearDark": "#8f3d22",
              "headwearLight": "#f0c7a4",
              "palette": "teal",
              "female": true,
              "elder": false,
              "glasses": false,
              "earrings": false
            }
          },
          {
            "id": "member-mxvqfqpgq3",
            "name": "Аиша",
            "fullName": "Аиша",
            "role": "младшая сестра",
            "relation": "родной человек",
            "generation": 3,
            "years": "2 года",
            "born": "2024",
            "city": "Самарканд",
            "bio": "",
            "quote": "",
            "facts": [
              {
                "label": "Любимое дело",
                "value": ""
              },
              {
                "label": "Хобби",
                "value": ""
              },
              {
                "label": "Суперсила",
                "value": ""
              }
            ],
            "tags": [],
            "favorite": false,
            "photo": "assets/img/members/yusupovlar/member-mxvqfqpgq3.jpg",
            "preset": "woman",
            "look": {
              "skin": "#e9b992",
              "skinShade": "#cf9a73",
              "hair": "#33231b",
              "hairStyle": "long",
              "facialHair": "none",
              "glassesColor": "#6b4a2b",
              "eyeColor": "#4b2e1f",
              "outfit": "#3c8a84",
              "outfitShade": "#28635e",
              "shirt": "#f6ead8",
              "accent": "#e2b05c",
              "accent2": "#e2b05c",
              "headwear": "none",
              "headwearColor": "#b95432",
              "headwearDark": "#8f3d22",
              "headwearLight": "#f0c7a4",
              "palette": "teal",
              "female": true,
              "elder": false,
              "glasses": false,
              "earrings": true
            }
          },
          {
            "id": "member-mxvqqbi6fk",
            "name": "Севара-биви",
            "fullName": "Севара-биви",
            "role": "старшая сестра",
            "relation": "родной человек",
            "generation": 3,
            "years": "",
            "born": "",
            "city": "Самарканд",
            "bio": "",
            "quote": "",
            "facts": [
              {
                "label": "Любимое дело",
                "value": ""
              },
              {
                "label": "Хобби",
                "value": ""
              },
              {
                "label": "Суперсила",
                "value": ""
              }
            ],
            "tags": [],
            "favorite": false,
            "photo": "assets/img/members/yusupovlar/member-mxvqqbi6fk.jpg",
            "preset": "woman",
            "look": {
              "skin": "#e9b992",
              "skinShade": "#cf9a73",
              "hair": "#33231b",
              "hairStyle": "long",
              "facialHair": "none",
              "glassesColor": "#6b4a2b",
              "eyeColor": "#4b2e1f",
              "outfit": "#3c8a84",
              "outfitShade": "#28635e",
              "shirt": "#f6ead8",
              "accent": "#e2b05c",
              "accent2": "#e2b05c",
              "headwear": "none",
              "headwearColor": "#b95432",
              "headwearDark": "#8f3d22",
              "headwearLight": "#f0c7a4",
              "palette": "teal",
              "female": true,
              "elder": false,
              "glasses": false,
              "earrings": true
            }
          },
          {
            "id": "member-mxvqr3gebk",
            "name": "София",
            "fullName": "София",
            "role": "младшая сестра",
            "relation": "родной человек",
            "generation": 3,
            "years": "11 месяцев",
            "born": "2025",
            "city": "Самарканд",
            "bio": "",
            "quote": "",
            "facts": [
              {
                "label": "Любимое дело",
                "value": ""
              },
              {
                "label": "Хобби",
                "value": ""
              },
              {
                "label": "Суперсила",
                "value": ""
              }
            ],
            "tags": [],
            "favorite": false,
            "photo": "assets/img/members/yusupovlar/member-mxvqr3gebk.jpg",
            "preset": "girl",
            "look": {
              "skin": "#ecc09b",
              "skinShade": "#d29e78",
              "hair": "#33231b",
              "hairStyle": "braids",
              "facialHair": "none",
              "glassesColor": "#6b4a2b",
              "eyeColor": "#4b2e1f",
              "outfit": "#3a8a84",
              "outfitShade": "#25625e",
              "shirt": "#f7eddc",
              "accent": "#e8bf78",
              "accent2": "#b95432",
              "headwear": "none",
              "headwearColor": "#b95432",
              "headwearDark": "#8f3d22",
              "headwearLight": "#f0c7a4",
              "palette": "teal",
              "female": true,
              "elder": false,
              "glasses": false,
              "earrings": false
            }
          }
        ]
      }
    }
  };
});
