/* 小橘英语角 · 五、六年级内容（冀教版三起 · 新教材上册） */

const CLUBS = {
  art: "the art club", music: "the music club", chess: "the chess club",
  sports: "the sports club", reading: "the reading club", science: "the science club",
  computer: "the computer club", dance: "the dance club", dancing: "the dance club",
  singing: "the singing club", "paper-cutting": "the paper-cutting club",
  "paper cutting": "the paper-cutting club", calligraphy: "the calligraphy club",
  football: "the football club", basketball: "the basketball club",
  piano: "the piano club", english: "the English club", drama: "the drama club",
  cooking: "the cooking club", craft: "the craft club", "board games": "the board games club"
};

const G5_UNITS = [
  {
    id: "g5-clubs", en: "School clubs", zh: "学校社团", emoji: "🎨",
    tint: "#FFE7D6", accent: "#EE7D4B",
    questions: [
      {
        kind: "open",
        q: "What club do you want to join?",
        zh: "你想加入什么社团？",
        keywords: Object.keys(CLUBS),
        extract: { slot: "club", map: CLUBS },
        hint: "I want to join the ... club.",
        sample: "I want to join the art club.",
        responses: {
          art: "The art club sounds fun!",
          music: "The music club sounds fun!",
          chess: "The chess club sounds fun!",
          reading: "The reading club sounds fun!",
          science: "The science club sounds fun!",
          computer: "The computer club sounds fun!",
          "paper-cutting": "The paper-cutting club sounds fun!",
          "paper cutting": "The paper-cutting club sounds fun!",
          calligraphy: "The calligraphy club sounds fun!",
          football: "The football club sounds fun!",
          drama: "The drama club sounds fun!",
          cooking: "The cooking club sounds fun!"
        },
        ack: "That club sounds fun!"
      },
      {
        kind: "open",
        q: (s) => `What do you do in ${s.club || "your club"}?`,
        zh: "你们在社团里做什么？",
        keywords: ["draw", "paint", "sing", "dance", "read", "play", "make", "cut", "write", "learn", "practice", "act", "cook", "watch", "listen", "chess", "piano", "stories", "pictures", "paper-cuts", "songs"],
        hint: "We ... in the club.",
        sample: (s) => {
          const c = (s.club || "").toLowerCase();
          if (c.includes("music") || c.includes("piano") || c.includes("singing")) return "We sing songs and play the piano.";
          if (c.includes("art")) return "We draw pictures and make paper-cuts.";
          if (c.includes("reading")) return "We read books and share stories.";
          if (c.includes("science")) return "We do experiments.";
          if (c.includes("computer")) return "We learn to use the computer.";
          if (c.includes("drama")) return "We act in short plays.";
          if (c.includes("cooking")) return "We learn to cook simple food.";
          if (c.includes("sports") || c.includes("football") || c.includes("basketball")) return "We play sports.";
          return "We do many fun things together.";
        },
        responses: {
          draw: "You draw pictures. How creative!",
          sing: "You sing songs. That sounds fun!",
          dance: "You dance. That sounds fun!",
          read: "You read books. Reading is great!",
          "paper-cuts": "You make paper-cuts. How beautiful!",
          chess: "You play chess. That's a good game!",
          piano: "You play the piano. How nice!",
          cook: "You learn to cook. Yum!"
        },
        ack: "That sounds fun!"
      },
      {
        kind: "open",
        q: (s) => `Why do you like ${s.club || "it"}?`,
        zh: "你为什么喜欢这个社团？",
        keywords: ["because", "fun", "interesting", "beautiful", "happy", "friends", "learn", "good", "like", "love", "relaxed", "creative"],
        hint: "Because we can ... / It is ...",
        sample: "Because we can learn new things and make friends.",
        responses: {
          fun: "Because it's fun. That's a good reason!",
          interesting: "Because it's interesting. Nice!",
          friends: "You can make friends there. That's wonderful!",
          learn: "You can learn new things. Great!",
          beautiful: "Because it's beautiful. How nice!"
        },
        ack: "That's a good reason!"
      },
      {
        kind: "open",
        q: "Who do you go to the club with?",
        zh: "你和谁一起去社团？",
        keywords: ["friend", "friends", "classmate", "classmates", "brother", "sister", "father", "mother", "dad", "mum", "mom", "teacher", "alone"],
        hint: "I go with my ...",
        sample: "I go with my friend.",
        responses: {
          friends: "Going with friends is fun!",
          friend: "Going with a friend is fun!",
          classmate: "Going with a classmate is fun!",
          classmates: "Going with classmates is fun!",
          alone: "Going alone is okay too. You can make new friends there!"
        },
        ack: "That sounds fun!"
      }
    ]
  },
  {
    id: "g5-sports-safety", en: "Sports games and safety", zh: "运动比赛与安全", emoji: "🏃",
    tint: "#E4F4FF", accent: "#4A96DA",
    questions: [
      {
        kind: "open",
        q: "What games do you like on Sports Day?",
        zh: "运动会时你喜欢什么项目？",
        keywords: ["running", "race", "relay", "football", "basketball", "jumping", "high jump", "long jump", "tug-of-war", "ping-pong", "badminton", "skipping", "rope", "swimming"],
        hint: "I like ... / My favourite game is ...",
        sample: "I like running and the relay race.",
        responses: {
          running: "Running is exciting!",
          relay: "The relay race is exciting!",
          football: "Football is fun!",
          basketball: "Basketball is fun!",
          "tug-of-war": "Tug-of-war is fun! Everyone pulls together!",
          jumping: "Jumping is fun!",
          "high jump": "The high jump is exciting!",
          "long jump": "The long jump is fun!",
          badminton: "Badminton is fun!",
          skipping: "Skipping is fun!"
        },
        ack: "That sounds like a fun game!"
      },
      {
        kind: "open",
        q: "What should we do to keep safe in sports?",
        zh: "运动时怎样保持安全？",
        keywords: ["warm up", "careful", "shoes", "water", "push", "listen", "rules", "slowly", "wait", "safe", "slow", "help", "follow"],
        hint: "We should warm up first. / We should be careful.",
        sample: "We should warm up and be careful.",
        responses: {
          "warm up": "Yes! We should warm up first.",
          careful: "Yes! Be careful when we play.",
          shoes: "Good! Wear sports shoes.",
          push: "Don't push others. That's not safe.",
          rules: "Yes! Follow the rules.",
          safe: "Safety first! Good job!"
        },
        ack: "That's a very good rule!"
      },
      {
        kind: "open",
        q: "What do you do when you fall down?",
        zh: "摔倒了怎么办？",
        keywords: ["get up", "careful", "tell", "teacher", "help", "hurt", "rest", "doctor", "cry", "slowly", "check", "sit"],
        hint: "I get up and tell my teacher.",
        sample: "I get up and tell my teacher if I am hurt.",
        responses: {
          "get up": "Yes, get up slowly and be careful.",
          teacher: "Yes! Tell your teacher.",
          help: "Yes! Ask for help.",
          hurt: "If you are hurt, tell your teacher. Good!",
          rest: "Yes, take a rest if you need it.",
          slowly: "Yes, get up slowly. Good!"
        },
        ack: "Good. You know how to stay safe!"
      },
      {
        kind: "open",
        q: "Which game is easy for you?",
        zh: "哪个项目对你来说比较容易？",
        keywords: ["easy", "running", "football", "basketball", "jumping", "swimming", "ping-pong", "badminton", "skipping", "race", "relay", "difficult", "hard"],
        hint: "Running is easy for me. Football is difficult.",
        sample: "Running is easy for me, and football is difficult.",
        responses: {
          easy: "Easy is nice! You can enjoy it.",
          running: "Running is easy for you. Great!",
          "ping-pong": "Ping-pong is easy for you. Great!",
          difficult: "It's okay if it's difficult. Practice makes perfect!",
          hard: "It's okay if it's hard. Keep trying!"
        },
        ack: "Good! Everyone is good at different things."
      }
    ]
  },
  {
    id: "g5-better-me", en: "A better me", zh: "做更好的自己", emoji: "🌱",
    tint: "#EAF8E2", accent: "#4DA362",
    questions: [
      {
        kind: "open",
        q: "What do you do to be healthy?",
        zh: "你怎样保持健康？",
        keywords: ["exercise", "run", "swim", "sleep", "eat", "vegetables", "fruit", "water", "milk", "walk", "sports", "early", "healthy", "play", "jump", "ride", "bike"],
        hint: "I exercise and eat healthy food.",
        sample: "I exercise for an hour and sleep early.",
        responses: {
          exercise: "Exercise makes you strong. Great!",
          vegetables: "Vegetables are good for you. Great!",
          fruit: "Fruit is healthy. Yum!",
          water: "Water is good for you. Great!",
          sleep: "Enough sleep is important. Good!",
          run: "Running is good exercise. Great!",
          swim: "Swimming is good exercise. Great!"
        },
        ack: "That's a healthy habit. Well done!"
      },
      {
        kind: "open",
        q: "How often do you exercise?",
        zh: "你多久锻炼一次？",
        keywords: ["always", "often", "sometimes", "never", "every day", "every week", "once", "twice", "three times", "week", "day"],
        hint: "I exercise every day. / I always ...",
        sample: "I always exercise in the morning.",
        responses: {
          "every day": "Every day! That's great!",
          "every week": "Every week is good. Keep it up!",
          always: "Always! You are very active!",
          often: "Often is good. Keep it up!",
          sometimes: "Sometimes is good. Try a little more!",
          never: "Never? Maybe you can start with a short walk."
        },
        ack: "Good! Exercise is important."
      },
      {
        kind: "open",
        q: "What is your good habit?",
        zh: "你有什么好习惯？",
        keywords: ["get up early", "go to bed early", "sleep early", "read", "exercise", "brush my teeth", "finish my homework", "help", "wash hands", "vegetables", "listen", "hard", "clean", "tidy"],
        hint: "I always ... / I ... every day.",
        sample: "I always get up early and read for 20 minutes.",
        responses: {
          "get up early": "Getting up early is a great habit!",
          read: "Reading every day is a great habit!",
          exercise: "Exercising is a great habit!",
          "brush my teeth": "Brushing your teeth is a good habit!",
          "finish my homework": "Finishing your homework is a good habit!",
          help: "Helping others is a good habit!",
          clean: "Keeping clean is a good habit!"
        },
        ack: "That's a good habit. Keep it up!"
      },
      {
        kind: "open",
        q: "What do you want to do better?",
        zh: "你想在哪方面做得更好？",
        keywords: ["english", "maths", "math", "chinese", "science", "sports", "running", "singing", "drawing", "reading", "writing", "listening", "speaking", "piano", "swimming", "practice"],
        hint: "I want to do better in ...",
        sample: "I want to do better in English.",
        responses: {
          english: "English is fun! You can do it!",
          maths: "Maths is fun! Keep practicing!",
          math: "Maths is fun! Keep practicing!",
          chinese: "Chinese is great! Keep reading!",
          sports: "Sports are fun! Keep moving!",
          running: "Keep running! You can do it!",
          reading: "Reading more will help. You can do it!",
          writing: "Keep writing! You can do it!",
          listening: "Listen carefully and practice. You can do it!",
          speaking: "Speak more and don't be afraid. You can do it!"
        },
        ack: "That's a great goal. You can do it!"
      }
    ]
  },
  {
    id: "g5-countries", en: "Countries", zh: "国家", emoji: "🌍",
    tint: "#E5EEFF", accent: "#4F79D8",
    questions: [
      {
        kind: "open",
        q: "Where are you from?",
        zh: "你来自哪里？",
        keywords: ["china", "chinese", "canada", "canadian", "the us", "the usa", "america", "american", "the uk", "britain", "british", "australia", "japan", "france"],
        hint: "I'm from ...",
        sample: "I'm from China.",
        responses: {
          china: "You're from China. Great!",
          canada: "Canada is a beautiful country!",
          "the us": "The US is a big country!",
          "the uk": "The UK is a beautiful country!",
          australia: "Australia is a beautiful country!"
        },
        ack: "That's a lovely place!"
      },
      {
        kind: "open",
        q: "Which country do you want to visit? Why?",
        zh: "你想去哪个国家？为什么？",
        keywords: ["china", "canada", "the us", "the usa", "america", "the uk", "britain", "australia", "japan", "france", "because", "beautiful", "famous", "people", "food", "interesting", "great", "nice", "animals"],
        hint: "I want to visit ... because ...",
        sample: "I want to visit Canada because it is beautiful.",
        responses: {
          canada: "Canada is beautiful! You can see lakes and forests.",
          "the us": "The US is big! There are many famous places.",
          "the uk": "The UK is beautiful! You can see old buildings.",
          australia: "Australia is great! You can see kangaroos.",
          japan: "Japan is interesting! You can see cherry blossoms.",
          because: "That's a good reason!"
        },
        ack: "What a wonderful dream!"
      },
      {
        kind: "open",
        q: "What language do you want to learn?",
        zh: "你想学什么语言？",
        keywords: ["english", "chinese", "french", "japanese", "spanish", "german", "russian", "korean"],
        hint: "I want to learn ...",
        sample: "I want to learn English because it is useful.",
        responses: {
          english: "English is very useful! You can travel and make friends.",
          chinese: "Chinese is a beautiful language!",
          french: "French sounds beautiful!",
          japanese: "Japanese is interesting!",
          spanish: "Spanish is fun to speak!"
        },
        ack: "Learning a language is fun!"
      },
      {
        kind: "open",
        q: "What is a famous place in China?",
        zh: "中国有什么著名的地方？",
        keywords: ["great wall", "beijing", "shanghai", "xi'an", "xian", "hangzhou", "west lake", "yellow mountain", "palace museum", "tian'anmen", "tiananmen", "guilin", "chengdu", "the bund", "mount tai"],
        hint: "The Great Wall is famous. / ... is famous.",
        sample: "The Great Wall is famous.",
        responses: {
          "great wall": "The Great Wall is famous! It is very long.",
          beijing: "Beijing is famous for its history.",
          shanghai: "Shanghai is a big and modern city!",
          "xi'an": "Xi'an is famous for its history!",
          xian: "Xi'an is famous for its history!",
          hangzhou: "Hangzhou is famous for West Lake!",
          guilin: "Guilin is famous for its beautiful hills and water!"
        },
        ack: "China has many wonderful places!"
      }
    ]
  },
  {
    id: "g5-cities", en: "Cities and hometowns", zh: "城市与家乡", emoji: "🏙️",
    tint: "#FFF0D8", accent: "#D9943B",
    questions: [
      {
        kind: "open",
        q: "Where is your hometown?",
        zh: "你的家乡在哪里？",
        keywords: ["cangzhou", "hebei", "china", "city", "town", "village", "north", "south", "east", "west"],
        hint: "My hometown is ...",
        sample: "My hometown is Cangzhou, Hebei.",
        skipNote: "不想说具体地点也没关系，可以点“跳过这一题”。",
        responses: {
          cangzhou: "Cangzhou is a nice city!",
          hebei: "Hebei is a nice place!",
          china: "China is a big and beautiful country!",
          village: "A village is a lovely place to live!"
        },
        ack: "That's a nice hometown!"
      },
      {
        kind: "open",
        q: "What is your hometown like?",
        zh: "你的家乡是什么样的？",
        keywords: ["big", "small", "beautiful", "clean", "busy", "quiet", "old", "new", "nice", "famous", "modern", "lovely", "green", "safe"],
        hint: "It is a ... city.",
        sample: "It is a beautiful city.",
        responses: {
          big: "Your hometown is big. There must be a lot to see!",
          small: "A small hometown can be very lovely!",
          beautiful: "Your hometown is beautiful. How nice!",
          clean: "A clean hometown is lovely!",
          busy: "A busy city is exciting!",
          quiet: "A quiet hometown is peaceful!",
          old: "An old city has a lot of history!",
          green: "A green city is beautiful!",
          safe: "A safe hometown is wonderful!"
        },
        ack: "That sounds like a nice place!"
      },
      {
        kind: "open",
        q: "What did you see in your city last weekend?",
        zh: "上周末你在城市里看到了什么？",
        keywords: ["saw", "park", "lake", "hill", "river", "museum", "library", "shop", "supermarket", "building", "buildings", "tall building", "tall buildings", "tree", "trees", "bridge", "car", "cars", "people", "flowers", "zoo"],
        hint: "I saw ...",
        sample: "I saw a lake and a hill.",
        responses: {
          park: "You saw a park. That's nice!",
          lake: "You saw a lake. How beautiful!",
          hill: "You saw a hill. Nice!",
          museum: "You saw a museum. How interesting!",
          library: "You saw a library. Great!",
          river: "You saw a river. How nice!",
          "tall buildings": "Tall buildings are impressive!",
          "tall building": "A tall building is impressive!",
          trees: "You saw trees. I love green trees!",
          zoo: "You saw a zoo. How fun!"
        },
        ack: "That sounds like a nice weekend!"
      },
      {
        kind: "open",
        q: "Which city do you want to visit? Why?",
        zh: "你想去哪个城市？为什么？",
        keywords: ["beijing", "shanghai", "xi'an", "xian", "hangzhou", "chengdu", "guangzhou", "qingdao", "harbin", "sanya", "because", "famous", "beautiful", "history", "food", "interesting", "great", "nice", "modern"],
        hint: "I want to visit ... because ...",
        sample: "I want to visit Beijing because it is famous.",
        responses: {
          beijing: "Beijing! You can see the Great Wall and the Palace Museum.",
          shanghai: "Shanghai! You can see the Bund and tall buildings.",
          "xi'an": "Xi'an! You can see the old city wall.",
          xian: "Xi'an! You can see the old city wall.",
          hangzhou: "Hangzhou! You can see West Lake.",
          chengdu: "Chengdu! You can see pandas and eat hotpot!",
          guangzhou: "Guangzhou! It is famous for its food!",
          qingdao: "Qingdao! You can see the sea!",
          because: "That's a good reason!"
        },
        ack: "What a great place to visit!"
      }
    ]
  },
  {
    id: "g5-trip", en: "What a wonderful trip!", zh: "美妙的旅行", emoji: "✈️",
    tint: "#E6F8F4", accent: "#19A79A",
    questions: [
      {
        kind: "open",
        q: "Where did you go on your last holiday?",
        zh: "你上次假期去了哪里？",
        keywords: ["beijing", "shanghai", "hainan", "chengdu", "xi'an", "xian", "qingdao", "hangzhou", "guilin", "zoo", "park", "hometown", "countryside", "grandparents"],
        hint: "I went to ...",
        sample: "I went to Beijing.",
        responses: {
          beijing: "Beijing! That's a wonderful trip!",
          shanghai: "Shanghai! That's a wonderful trip!",
          hainan: "Hainan! The sea is beautiful!",
          chengdu: "Chengdu! Did you see pandas?",
          qingdao: "Qingdao! The sea is beautiful!",
          guilin: "Guilin! The hills and water are beautiful!",
          "grandparents": "You visited your grandparents. That's lovely!",
          zoo: "The zoo is fun! Did you see pandas?",
          park: "A park is a nice place to visit."
        },
        ack: "That sounds like a lovely trip!"
      },
      {
        kind: "open",
        q: "How did you get there?",
        zh: "你怎么去的？",
        keywords: ["by train", "by plane", "by car", "by bus", "by subway", "on foot", "train", "plane", "car", "bus", "subway", "walked", "drove", "flew", "took"],
        hint: "I went there by ...",
        sample: "I went there by plane.",
        responses: {
          "by train": "By train. That's a fun way to travel!",
          train: "By train. That's a fun way to travel!",
          "by plane": "By plane. That's fast!",
          plane: "By plane. That's fast!",
          "by car": "By car. You can see a lot on the way!",
          car: "By car. You can see a lot on the way!",
          "by bus": "By bus. That's a good way to travel!",
          bus: "By bus. That's a good way to travel!",
          "on foot": "On foot. That's good exercise!",
          walked: "You walked there. That's good exercise!"
        },
        ack: "That's a good way to travel!"
      },
      {
        kind: "open",
        q: "What did you do there?",
        zh: "你在那里做了什么？",
        keywords: ["visited", "saw", "ate", "took photos", "played", "swam", "climbed", "bought", "went", "had", "rode", "watched", "played games", "took pictures"],
        hint: "I ... there.",
        sample: "I visited the Great Wall and took photos.",
        responses: {
          visited: "You visited a nice place. Great!",
          saw: "You saw something interesting. Nice!",
          ate: "You ate something delicious. Yum!",
          "took photos": "You took photos. That's a great way to remember the trip!",
          played: "You played there. That sounds fun!",
          swam: "You swam there. How fun!",
          climbed: "You climbed a mountain. How exciting!",
          bought: "You bought something. Nice!",
          "took pictures": "You took pictures. That's a great way to remember the trip!"
        },
        ack: "That sounds like a wonderful day!"
      },
      {
        kind: "open",
        q: "How was your trip?",
        zh: "你的旅行怎么样？",
        keywords: ["wonderful", "great", "good", "happy", "exciting", "fun", "tired", "nice", "beautiful", "amazing", "interesting"],
        hint: "It was ...",
        sample: "It was wonderful.",
        responses: {
          wonderful: "Wonderful! I'm glad you had a good time!",
          great: "Great! I'm glad you had a good time!",
          exciting: "Exciting! That sounds fun!",
          fun: "Fun! That's wonderful!",
          tired: "Tired but happy, right? Good job!",
          beautiful: "Beautiful! What a nice trip!",
          amazing: "Amazing! That's a great trip!"
        },
        ack: "That sounds like a great trip!"
      }
    ]
  }
];

const G6_UNITS = [
  {
    id: "g6-money", en: "Pocket money", zh: "零花钱", emoji: "💰",
    tint: "#FFF3C9", accent: "#D8A01A",
    questions: [
      {
        kind: "yesno",
        q: "Do you get pocket money?",
        zh: "你有零花钱吗？",
        keywords: ["yes", "no", "get", "sometimes", "every week", "every month", "week", "month"],
        hint: "Yes, I do. / No, I don't.",
        sample: "Yes, I get pocket money every week.",
        skipNote: "不想聊钱的事也没关系，可以点“跳过这一题”。",
        responses: {
          yes: "Great! Pocket money can teach us to plan.",
          no: "That's okay. You can still learn to save.",
          "every week": "Every week! That's a good habit.",
          "every month": "Every month! That's a good habit."
        },
        ack: "Thanks for sharing!"
      },
      {
        kind: "open",
        q: "What do you spend your pocket money on?",
        zh: "你的零花钱花在什么上？",
        keywords: ["books", "book", "pens", "snacks", "toys", "gifts", "dolls", "games", "ice cream", "candy", "stationery", "save", "saving", "presents", "clothes", "food"],
        hint: "I spend it on ...",
        sample: "I spend it on books and pens.",
        responses: {
          books: "Books are a great choice!",
          snacks: "Snacks are nice, but don't forget to save!",
          gifts: "Gifts are a lovely choice!",
          dolls: "Dolls are fun!",
          games: "Games are fun! Remember to save some money too.",
          save: "Saving is a great choice!",
          saving: "Saving is a great choice!"
        },
        ack: "That's a good choice!"
      },
      {
        kind: "open",
        q: "How do you save money?",
        zh: "你怎样存钱？",
        keywords: ["save", "bank", "piggy bank", "box", "plan", "spend", "don't buy", "not buy", "put", "money", "spend less"],
        hint: "I save my money in ... / I ...",
        sample: "I save my money in a piggy bank.",
        responses: {
          "piggy bank": "A piggy bank is a great way to save!",
          bank: "A bank is a safe place for money!",
          box: "A money box is a good place to save!",
          plan: "Making a plan is smart!",
          "spend less": "Spending less is a good way to save!",
          "don't buy": "Good! Think before you buy."
        },
        ack: "That's a smart way to save!"
      },
      {
        kind: "open",
        q: "What do you want to buy with your pocket money?",
        zh: "你想用零花钱买什么？",
        keywords: ["books", "book", "gift", "doll", "toy", "game", "bike", "bicycle", "watch", "pens", "clothes", "shoes", "present", "schoolbag"],
        hint: "I want to buy ...",
        sample: "I want to buy a book for my friend.",
        responses: {
          books: "Books are a wonderful choice!",
          gift: "A gift for someone. That's very kind!",
          doll: "A doll. That sounds fun!",
          toy: "A toy. That sounds fun!",
          game: "A game. That sounds fun!",
          bike: "A bike is great for exercise!",
          watch: "A watch is useful!",
          present: "A present for someone. That's very kind!"
        },
        ack: "That's a nice plan!"
      }
    ]
  },
  {
    id: "g6-problems", en: "How to solve problems", zh: "如何解决问题", emoji: "🧩",
    tint: "#E9ECFF", accent: "#6A6FD6",
    questions: [
      {
        kind: "open",
        q: "What do you do when you have a problem?",
        zh: "遇到问题时，你会怎么做？",
        keywords: ["think", "ask", "teacher", "parents", "parent", "friend", "friends", "help", "try", "read", "calm", "tell", "find", "solve", "plan", "wait"],
        hint: "I think about it and ask for help.",
        sample: "I think about it and ask my teacher for help.",
        responses: {
          think: "Thinking first is a great idea!",
          ask: "Asking for help is smart!",
          teacher: "Your teacher can help. Good!",
          parents: "Your parents can help. Good!",
          friend: "A friend can help. Good!",
          calm: "Staying calm helps us think. Great!",
          try: "Keep trying. You can do it!"
        },
        ack: "That's a smart way to solve a problem."
      },
      {
        kind: "open",
        q: "What can you do if you lose your book?",
        zh: "如果你丢了书，会怎么办？",
        keywords: ["look for", "find", "ask", "teacher", "classmate", "classmates", "friends", "lost and found", "check", "search", "remember", "bag", "desk", "home"],
        hint: "I can look for it and ask my teacher.",
        sample: "I can look for it and ask my teacher for help.",
        responses: {
          "look for": "Yes! Look for it carefully.",
          "lost and found": "The lost and found office is a good place to check!",
          teacher: "Yes! Ask your teacher.",
          classmates: "Yes! Ask your classmates.",
          check: "Good idea! Check your bag and desk.",
          find: "I hope you find it! Good plan."
        },
        ack: "That's a good plan!"
      },
      {
        kind: "open",
        q: "What do you do when your friend is sad?",
        zh: "朋友难过时，你会怎么做？",
        keywords: ["talk", "listen", "help", "cheer up", "play", "ask", "hug", "care", "share", "smile", "friend", "kind"],
        hint: "I talk to my friend and listen.",
        sample: "I talk to my friend and try to cheer him up.",
        responses: {
          talk: "Talking can help a lot. Good!",
          listen: "Listening is very kind. Good!",
          help: "Helping your friend is kind. Good!",
          "cheer up": "Yes! Try to cheer your friend up.",
          play: "Playing together can help. Good!",
          kind: "You are a kind friend!"
        },
        ack: "You are a kind friend."
      },
      {
        kind: "open",
        q: "Tell me about a problem you solved.",
        zh: "说说你解决过的一个问题。",
        keywords: ["lost", "found", "asked", "tried", "practiced", "fixed", "learned", "solved", "homework", "maths", "math", "english", "read", "help", "finally", "difficult"],
        hint: "I lost ... / I tried ... and then ...",
        sample: "I lost my book. I asked my teacher and found it.",
        responses: {
          lost: "You found a way to solve it. Great!",
          tried: "You tried again. That's perseverance!",
          practiced: "You practiced and got better. Great!",
          fixed: "You fixed it. Good job!",
          asked: "You asked for help. Smart!",
          finally: "You solved it! Well done!",
          solved: "You solved it! Well done!"
        },
        ack: "Great job solving the problem!"
      }
    ]
  },
  {
    id: "g6-volunteering", en: "Volunteering", zh: "志愿服务", emoji: "🤝",
    tint: "#FFE8E8", accent: "#E46565",
    questions: [
      {
        kind: "open",
        q: "What can you do to help others?",
        zh: "你能做什么来帮助别人？",
        keywords: ["help", "clean", "pick up", "visit", "read", "sing", "give", "share", "sort", "carry", "listen", "cheer", "donate", "plant", "water"],
        hint: "I can ...",
        sample: "I can pick up waste in the park.",
        responses: {
          clean: "Cleaning up helps everyone. Great!",
          "pick up": "Picking up waste keeps our city clean. Great!",
          visit: "Visiting others can make them happy. Great!",
          read: "Reading to others is a lovely idea!",
          sing: "Singing can make people smile. How nice!",
          share: "Sharing is a kind thing to do!",
          sort: "Sorting things is very helpful!",
          carry: "Carrying things for others is helpful!"
        },
        ack: "That's a kind thing to do!"
      },
      {
        kind: "open",
        q: "Where can we volunteer?",
        zh: "我们可以在哪里做志愿服务？",
        keywords: ["park", "library", "nursing home", "animal shelter", "school", "community", "hospital", "zoo", "street", "beach", "garden", "old people's home"],
        hint: "We can volunteer at ...",
        sample: "We can volunteer at the animal shelter.",
        responses: {
          park: "We can clean up the park. Great!",
          library: "We can sort books at the library. Great!",
          "nursing home": "We can visit the elderly at the nursing home. How kind!",
          "animal shelter": "We can help animals at the shelter. How kind!",
          school: "We can help at school. Great!",
          community: "We can help our community. Great!",
          beach: "We can clean up the beach. Great!"
        },
        ack: "That's a great place to volunteer!"
      },
      {
        kind: "open",
        q: "What did you do on your last volunteer day?",
        zh: "你上次志愿活动做了什么？",
        keywords: ["cleaned", "picked up", "helped", "visited", "read", "sang", "played", "gave", "sorted", "planted", "watered", "waste", "rubbish", "books", "elderly", "children"],
        hint: "I ... / We ...",
        sample: "I picked up waste in the park.",
        responses: {
          cleaned: "You cleaned up. Well done!",
          "picked up": "You picked up waste. Great job!",
          helped: "You helped others. How kind!",
          visited: "You visited others. How kind!",
          read: "You read to others. How nice!",
          sang: "You sang for others. How nice!",
          sorted: "You sorted things. Very helpful!",
          planted: "You planted trees. Great for the earth!"
        },
        ack: "You did a wonderful job!"
      },
      {
        kind: "open",
        q: "Why is volunteering good?",
        zh: "为什么做志愿服务很好？",
        keywords: ["help", "happy", "kind", "learn", "community", "love", "care", "make", "clean", "friends", "good", "because"],
        hint: "Because we can ...",
        sample: "Because we can help people and make our city clean.",
        responses: {
          help: "Helping others is a wonderful reason!",
          happy: "It makes people happy. That's wonderful!",
          kind: "Volunteering is a kind thing to do!",
          learn: "You can learn new things. Great!",
          community: "You can make your community better. Great!",
          clean: "You can make our city clean. Great!"
        },
        ack: "That's a wonderful reason!"
      }
    ]
  },
  {
    id: "g6-green", en: "Going green", zh: "绿色生活", emoji: "🌍",
    tint: "#E2F7EA", accent: "#2EA66C",
    questions: [
      {
        kind: "open",
        q: "What can we do to help the earth?",
        zh: "我们能做什么来帮助地球？",
        keywords: ["plant trees", "save water", "save electricity", "recycle", "reuse", "turn off", "pick up", "walk", "bike", "ride", "take the bus", "use less", "plastic", "green", "clean"],
        hint: "We can ...",
        sample: "We can plant trees and save water.",
        responses: {
          "plant trees": "Planting trees is great for the earth!",
          "save water": "Saving water is important!",
          "save electricity": "Saving electricity is important!",
          recycle: "Recycling is great!",
          reuse: "Reusing things is smart!",
          "turn off": "Turning off lights saves energy!",
          "pick up": "Picking up waste keeps our earth clean!",
          walk: "Walking is good for the earth!",
          bike: "Riding a bike is good for the earth!",
          "take the bus": "Taking the bus is a green choice!"
        },
        ack: "That's a great way to help the earth!"
      },
      {
        kind: "open",
        q: "How do you save water or electricity at home?",
        zh: "你在家怎样节约用水或用电？",
        keywords: ["turn off", "light", "lights", "tv", "fan", "tap", "shower", "reuse", "water", "short", "quick", "unplug", "save", "ride", "walk"],
        hint: "I turn off ... / I ...",
        sample: "I turn off the lights when I leave the room.",
        responses: {
          "turn off": "Turning things off is a great habit!",
          light: "Turning off lights saves electricity!",
          lights: "Turning off lights saves electricity!",
          tv: "Turning off the TV saves electricity!",
          fan: "Turning off the fan saves electricity!",
          tap: "Turning off the tap saves water!",
          shower: "Taking a short shower saves water!",
          unplug: "Unplugging saves electricity!",
          reuse: "Reusing water is smart!"
        },
        ack: "That's a very green habit!"
      },
      {
        kind: "open",
        q: "What do you do with old things?",
        zh: "旧东西你会怎么处理？",
        keywords: ["recycle", "reuse", "give", "donate", "make", "sell", "fix", "repair", "share", "clothes", "toys", "books", "bottles", "boxes"],
        hint: "We can reuse or recycle them.",
        sample: "We can give old clothes to others or recycle them.",
        responses: {
          recycle: "Recycling is great!",
          reuse: "Reusing is smart!",
          give: "Giving old things to others is kind!",
          donate: "Donating old things is kind!",
          make: "Making new things from old things is creative!",
          sell: "Selling old things is a good idea!",
          fix: "Fixing things is better than throwing them away!",
          repair: "Repairing things is better than throwing them away!"
        },
        ack: "That's a great way to reduce waste!"
      },
      {
        kind: "open",
        q: "Why is going green important?",
        zh: "为什么绿色生活很重要？",
        keywords: ["earth", "clean", "healthy", "animals", "future", "air", "water", "home", "because", "protect", "beautiful", "live", "people"],
        hint: "Because we want ...",
        sample: "Because we want a clean and healthy earth.",
        responses: {
          earth: "We want to protect our earth. Great!",
          clean: "A clean earth is important!",
          healthy: "A healthy earth keeps us healthy!",
          animals: "We want to protect animals too!",
          future: "We want a good future for everyone!",
          air: "Clean air is important!",
          water: "Clean water is important!",
          protect: "Protecting the earth is important!"
        },
        ack: "That's a very important reason!"
      }
    ]
  },
  {
    id: "g6-holiday", en: "Holiday fun", zh: "假期乐趣", emoji: "🎉",
    tint: "#FFE9F1", accent: "#D85A8B",
    questions: [
      {
        kind: "open",
        q: "What do you usually do on holiday?",
        zh: "假期里你通常做什么？",
        keywords: ["travel", "visit", "play", "read", "watch", "swim", "go", "eat", "sleep", "draw", "sing", "dance", "friends", "family", "park", "zoo", "trip"],
        hint: "I usually ...",
        sample: "I usually visit my grandparents and read books.",
        responses: {
          travel: "Travelling is fun!",
          visit: "Visiting family is lovely!",
          play: "Playing is fun!",
          read: "Reading on holiday is lovely!",
          swim: "Swimming is fun!",
        },
        ack: "That sounds like a fun holiday!"
      },
      {
        kind: "open",
        q: "Tell me about your last holiday.",
        zh: "说说你上一次假期。",
        keywords: ["went", "visited", "saw", "ate", "played", "stayed", "traveled", "travelled", "had", "family", "friends", "beach", "mountain", "park", "zoo", "grandparents", "wonderful", "happy"],
        hint: "I went to ... I ...",
        sample: "I went to the beach with my family. We swam and played games.",
        responses: {
          beach: "The beach sounds lovely!",
          mountain: "The mountains are beautiful!",
          family: "A holiday with family is lovely!",
          friends: "A holiday with friends is fun!",
          zoo: "The zoo is fun!",
          grandparents: "You visited your grandparents. How nice!",
        },
        ack: "That sounds like a lovely holiday!"
      },
      {
        kind: "open",
        q: "What was the best part of your holiday?",
        zh: "假期里最棒的部分是什么？",
        keywords: ["best", "visited", "saw", "ate", "played", "swam", "friends", "family", "food", "beach", "zoo", "trip", "fun"],
        hint: "The best part was ...",
        sample: "The best part was swimming in the sea.",
        responses: {
          swam: "Swimming in the sea is the best!",
          "visited": "Visiting a new place is exciting!",
          played: "Playing with friends is fun!",
          family: "Time with family is the best!",
          friends: "Time with friends is the best!",
          food: "Delicious food makes a holiday great!",
          beach: "The beach is a wonderful place!"
        },
        ack: "That sounds like the best part!"
      },
      {
        kind: "open",
        q: "What do you want to do next holiday?",
        zh: "下次假期你想做什么？",
        keywords: ["want", "go", "visit", "learn", "try", "swim", "travel", "see", "play", "read", "ride", "camp", "beach", "mountain", "zoo", "disney"],
        hint: "I want to ...",
        sample: "I want to visit Beijing and see the Great Wall.",
        responses: {
          go: "Going somewhere new is exciting!",
          visit: "Visiting a new place is exciting!",
          learn: "Learning something new on holiday is fun!",
          try: "Trying something new is exciting!",
          swim: "Swimming is fun!",
          travel: "Travelling is exciting!",
          "see": "Seeing new things is exciting!",
          beach: "The beach is a great plan!",
          zoo: "The zoo is a great plan!"
        },
        ack: "That sounds like a great plan!"
      }
    ]
  },
  {
    id: "g6-festivals", en: "Chinese festivals", zh: "中国传统节日", emoji: "🏮",
    tint: "#FFE7D9", accent: "#E15D4A",
    questions: [
      {
        kind: "open",
        q: "What is your favourite Chinese festival?",
        zh: "你最喜欢哪个中国传统节日？",
        keywords: ["spring festival", "mid-autumn festival", "mid autumn festival", "dragon boat festival", "lantern festival", "double ninth festival", "chongyang festival", "new year"],
        hint: "My favourite festival is ...",
        sample: "My favourite festival is the Spring Festival.",
        responses: {
          "spring festival": "The Spring Festival is a wonderful time for family!",
          "mid-autumn festival": "The Mid-Autumn Festival is a lovely time!",
          "dragon boat festival": "The Dragon Boat Festival is fun!",
          "lantern festival": "The Lantern Festival is beautiful!",
          "double ninth festival": "The Double Ninth Festival is a time to show love to the elderly!",
          "chongyang festival": "The Double Ninth Festival is a time to show love to the elderly!"
        },
        ack: "Chinese festivals are wonderful!"
      },
      {
        kind: "open",
        q: "What do you do on the Spring Festival?",
        zh: "春节时你们做什么？",
        keywords: ["clean", "dumplings", "family dinner", "red packets", "fireworks", "visit", "new clothes", "couplets", "lion dance", "watch", "tv", "gifts", "reunion", "family"],
        hint: "We clean the house, make dumplings and ...",
        sample: "We clean the house, make dumplings and visit our family.",
        responses: {
          "clean": "Cleaning the house is a Spring Festival tradition!",
          "dumplings": "Making dumplings is fun!",
          "family dinner": "A family dinner is lovely!",
          "red packets": "Red packets are a fun tradition!",
          "fireworks": "Fireworks are beautiful!",
          "new clothes": "New clothes for the new year!",
          "couplets": "Couplets make the house festive!",
          "lion dance": "The lion dance is exciting!",
          "visit": "Visiting family is important during the Spring Festival!",
          family: "Family time is the best part of the Spring Festival!"
        },
        ack: "That sounds like a happy Spring Festival!"
      },
      {
        kind: "open",
        q: "What do you eat at the Mid-Autumn Festival?",
        zh: "中秋节你们吃什么？",
        keywords: ["mooncakes", "mooncake", "fruit", "dinner", "duck", "crab", "soup", "tea"],
        hint: "We eat ...",
        sample: "We eat mooncakes.",
        responses: {
          mooncakes: "Mooncakes are delicious!",
          mooncake: "Mooncakes are delicious!",
          fruit: "Fruit is a nice treat!",
          dinner: "A family dinner is lovely!",
          crab: "Crab is a special treat!"
        },
        ack: "That sounds delicious!"
      },
      {
        kind: "open",
        q: "Why do you like the festival?",
        zh: "你为什么喜欢这个节日？",
        keywords: ["because", "family", "together", "food", "fun", "happy", "gifts", "holiday", "delicious", "love", "friends", "red packets"],
        hint: "Because my family gets together and ...",
        sample: "Because my family gets together and we have a big dinner.",
        responses: {
          family: "Family time is precious. That's a great reason!",
          together: "Being together is the best part!",
          food: "The food is delicious! That's a good reason!",
          happy: "It makes you happy. That's wonderful!",
          gifts: "Gifts are exciting!",
          "red packets": "Red packets are exciting!",
        },
        ack: "That's a lovely reason!"
      }
    ]
  }
];
