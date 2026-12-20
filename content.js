/* 小橘英语角 · 内容库（冀教版三起 · 四到六年级上册）
   每个话题 4 个问题；先问、等孩子想、再回应。 */

const SUBJECTS = {
  music: "music", art: "art", english: "English", chinese: "Chinese",
  maths: "maths", math: "maths", science: "science", pe: "PE",
  computer: "computer", "computer science": "computer",
  history: "history", geography: "geography", biology: "biology",
  it: "IT", "information technology": "IT"
};

const SPORTS = {
  basketball: "basketball", football: "football", "ping-pong": "ping-pong",
  "ping pong": "ping-pong", swimming: "swimming", running: "running",
  jogging: "jogging", badminton: "badminton", tennis: "tennis",
  dancing: "dancing", dance: "dancing", riding: "riding",
  skating: "skating", skateboarding: "skateboarding",
  volleyball: "volleyball", baseball: "baseball", cycling: "cycling",
  hiking: "hiking", "table tennis": "table tennis", "kung fu": "kung fu",
  skiing: "skiing", "jumping rope": "jumping rope"
};

const JOBS = {
  doctor: "a doctor", nurse: "a nurse", teacher: "a teacher",
  cook: "a cook", farmer: "a farmer", worker: "a worker",
  "police officer": "a police officer", police: "a police officer",
  firefighter: "a firefighter", fireman: "a firefighter",
  driver: "a driver", engineer: "an engineer", "office worker": "an office worker",
  businessman: "a businessman", businesswoman: "a businesswoman",
  pilot: "a pilot", artist: "an artist", singer: "a singer",
  writer: "a writer", scientist: "a scientist", vet: "a vet",
  soldier: "a soldier", "football player": "a football player",
  "basketball player": "a basketball player", programmer: "a programmer",
  astronaut: "an astronaut", "tour guide": "a tour guide",
  "shop assistant": "a shop assistant", "taxi driver": "a taxi driver"
};

const JOB_WORDS = Object.keys(JOBS);

const PRAISE = ["Nice!", "Great!", "Good job!", "Well done!", "Wonderful!", "That's great!"];

const G4_RAW = [
  {
    id: "school", en: "School life", zh: "学校生活", emoji: "🏫",
    tint: "#FFE9C7", accent: "#F39A2B", intro: "Let's talk about school!",
    questions: [
      {
        kind: "open",
        q: "What's your favourite subject?",
        zh: "你最喜欢什么科目？",
        keywords: Object.keys(SUBJECTS),
        extract: { slot: "subject", map: SUBJECTS },
        hint: "I like ... / My favourite subject is ...",
        sample: "I like English. It is interesting.",
        responses: {
          music: "Great! You like music. Music is fun!",
          art: "Great! You like art. Art is creative!",
          english: "Great! You like English. English is useful!",
          chinese: "Great! You like Chinese. Chinese is beautiful!",
          maths: "Great! You like maths. Maths is interesting!",
          math: "Great! You like maths. Maths is interesting!",
          science: "Great! You like science. Science is cool!",
          pe: "Great! You like PE. PE is fun!",
          computer: "Great! You like computer class. That's cool!"
        },
        ack: "Great! That's a nice subject."
      },
      {
        kind: "open",
        q: (s) => `Why do you like ${s.subject || "it"}?`,
        zh: "你为什么喜欢它？",
        keywords: ["because", "fun", "interesting", "easy", "good", "nice", "cool", "useful", "helpful", "happy", "love", "teacher"],
        hint: "Because it is ... / I like it because ...",
        sample: "Because it is interesting and fun.",
        responses: {
          fun: "Because it's fun. That's a great reason!",
          interesting: "Because it's interesting. I like that!",
          easy: "Because it's easy. That's a good reason!",
          useful: "Because it's useful. Yes!",
          helpful: "Because it's helpful. Good reason!",
          teacher: "A good teacher makes class fun! Nice!"
        },
        ack: "That's a good reason. Thank you for telling me."
      },
      {
        kind: "open",
        q: (s) => `What do you do in your ${s.subject ? s.subject + " " : ""}class?`,
        zh: "你们在课上做什么？",
        keywords: ["read", "write", "draw", "sing", "play", "listen", "speak", "learn", "run", "jump", "use", "computer", "experiments", "books", "songs", "games"],
        hint: "We read and write. / We ... in class.",
        sample: "We read books and write sentences.",
        responses: {
          read: "You read in class. Reading is wonderful!",
          write: "You write in class. Good practice!",
          draw: "You draw in class. That's creative!",
          sing: "You sing in class. That sounds fun!",
          play: "You play games in class. That sounds fun!",
          experiments: "You do experiments. How exciting!"
        },
        ack: "That sounds like a fun class!"
      },
      {
        kind: "open",
        q: "Is there a library at your school? What do you do there?",
        zh: "学校有图书馆吗？你在那里做什么？",
        keywords: ["yes", "no", "read", "borrow", "books", "quiet", "study", "library"],
        hint: "Yes, we do. We ... there. / No, we don't.",
        sample: "Yes, we do. We read books there.",
        responses: {
          yes: "A library is a great place! We can read there.",
          no: "That's okay. You can read at home too.",
          read: "You read books there. Reading is fun!",
          borrow: "You borrow books. That's great!",
          quiet: "You keep quiet there. Good job!"
        },
        ack: "That's a lovely answer."
      }
    ]
  },
  {
    id: "rules", en: "School rules", zh: "学校规则", emoji: "🚸",
    tint: "#E3F4FF", accent: "#3F8FD8", intro: "Let's talk about school rules!",
    questions: [
      {
        kind: "open",
        q: "What should we do in the library?",
        zh: "在图书馆，我们应该怎么做？",
        keywords: ["keep", "quiet", "read", "books", "no", "talk", "don't", "walk", "borrow", "sit"],
        hint: "We should keep quiet. / We should read books.",
        sample: "We should keep quiet and read books.",
        responses: {
          quiet: "Yes! We should keep quiet in the library.",
          read: "Yes! We can read books in the library.",
          borrow: "We can borrow books there. Nice!",
          sit: "We should sit and read quietly. Good!"
        },
        ack: "That's right. Good thinking!"
      },
      {
        kind: "yesno",
        q: "Can we run in the classroom?",
        zh: "我们能在教室里跑吗？",
        keywords: ["no", "can't", "cannot", "not", "dangerous", "wall", "safe", "walk"],
        hint: "No, we can't. It's dangerous.",
        sample: "No, we can't. It is dangerous.",
        responses: {
          no: "Right! We can't run in the classroom. It's not safe.",
          "can't": "Right! We can't run in the classroom. It's dangerous.",
          cannot: "Right! We can't run in the classroom. It's dangerous.",
          dangerous: "Yes, it's dangerous. We should walk.",
          walk: "Yes! We should walk, not run."
        },
        ack: "Good. Safety first!"
      },
      {
        kind: "open",
        q: "What are the rules at your school?",
        zh: "你们学校有哪些规则？",
        keywords: ["walk", "run", "quiet", "listen", "don't", "no", "keep", "clean", "food", "late", "help", "stand", "wait", "talk", "write", "read", "class"],
        hint: "We should walk. / Don't run in the classroom.",
        sample: "We should walk in the hallway. Don't run in the classroom.",
        responses: {
          walk: "Yes, we should walk. Good!",
          quiet: "Keeping quiet is a good rule.",
          clean: "Yes, keep our school clean!",
          help: "Helping others is a nice rule.",
          listen: "Listening carefully is important."
        },
        ack: "Those are good rules. Thank you!"
      },
      {
        kind: "open",
        q: "What should we do when the teacher is talking?",
        zh: "老师讲话时，我们应该做什么？",
        keywords: ["listen", "quiet", "sit", "don't", "talk", "wait", "look", "careful"],
        hint: "We should listen. / We should keep quiet.",
        sample: "We should listen and keep quiet.",
        responses: {
          listen: "Yes! We should listen to the teacher.",
          quiet: "Yes! We should keep quiet.",
          sit: "We should sit nicely and listen.",
          look: "We should look at the teacher. Good!"
        },
        ack: "That's a very good answer."
      }
    ]
  },
  {
    id: "sports", en: "Sports", zh: "运动", emoji: "⚽",
    tint: "#E8F7E4", accent: "#35A06A", intro: "Let's talk about sports!",
    questions: [
      {
        kind: "open",
        q: "What sport do you like?",
        zh: "你喜欢什么运动？",
        keywords: Object.keys(SPORTS),
        extract: { slot: "sport", map: SPORTS },
        hint: "I like ... / My favourite sport is ...",
        sample: "I like basketball.",
        responses: {
          basketball: "Great! Basketball is exciting!",
          football: "Great! Football is fun!",
          "ping-pong": "Great! Ping-pong is fast and fun!",
          "ping pong": "Great! Ping-pong is fast and fun!",
          swimming: "Great! Swimming is wonderful!",
          running: "Great! Running makes you strong!",
          badminton: "Great! Badminton is fun!",
          tennis: "Great! Tennis is exciting!",
          dancing: "Great! Dancing is fun!",
          riding: "Great! Riding is fun!"
        },
        ack: "That's a fun sport!"
      },
      {
        kind: "open",
        q: (s) => `Why do you like ${s.sport || "it"}?`,
        zh: "你为什么喜欢这项运动？",
        keywords: ["because", "fun", "interesting", "healthy", "strong", "exciting", "good", "happy", "exercise", "friends"],
        hint: "Because it is fun. / It makes me strong.",
        sample: "Because it is fun and healthy.",
        responses: {
          fun: "Because it's fun. That's a great reason!",
          healthy: "Because it's healthy. Very good!",
          strong: "It makes you strong. Nice!",
          exciting: "Because it's exciting. I like that!"
        },
        ack: "That's a good reason."
      },
      {
        kind: "open",
        q: "Who do you play with?",
        zh: "你和谁一起玩/运动？",
        keywords: ["friend", "friends", "father", "mother", "dad", "mum", "mom", "brother", "sister", "classmate", "classmates", "parents", "coach", "teacher", "family"],
        hint: "I play with my ...",
        sample: "I play with my friends.",
        responses: {
          friends: "Playing with friends is fun!",
          friend: "Playing with a friend is fun!",
          father: "Playing with your father is fun!",
          dad: "Playing with your dad is fun!",
          mother: "Playing with your mother is fun!",
          mum: "Playing with your mum is fun!",
          brother: "Playing with your brother is fun!",
          sister: "Playing with your sister is fun!",
          classmates: "Playing with your classmates is fun!"
        },
        ack: "That sounds like fun!"
      },
      {
        kind: "yesno",
        q: "Do you like PE class?",
        zh: "你喜欢体育课吗？",
        keywords: ["yes", "no", "like", "love", "fun", "good", "tired", "football", "basketball", "running"],
        hint: "Yes, I do. / No, I don't.",
        sample: "Yes, I do. We play football in PE class.",
        responses: {
          yes: "Great! PE class is fun!",
          no: "That's okay. Maybe you can try a new sport.",
          fun: "PE class is fun!",
          tired: "PE can make you tired, but it's good for you."
        },
        ack: "That's a good answer."
      }
    ]
  },
  {
    id: "jobs", en: "Jobs", zh: "职业", emoji: "🧑‍🏫",
    tint: "#F3E8FF", accent: "#8962D8", intro: "Let's talk about jobs!",
    questions: [
      {
        kind: "open",
        q: "What does your father do?",
        zh: "你爸爸做什么工作？",
        keywords: JOB_WORDS,
        extract: { slot: "fatherJob", map: JOBS },
        hint: "He is a ...",
        sample: "He is a doctor.",
        responses: {
          doctor: "Your father is a doctor. That's a very important job!",
          teacher: "Your father is a teacher. He must be very kind!",
          cook: "Your father is a cook. That sounds delicious!",
          farmer: "Your father is a farmer. He works very hard!",
          worker: "Your father is a worker. He works hard!",
          driver: "Your father is a driver. He helps us get around!",
          engineer: "Your father is an engineer. How cool!",
          police: "Your father is a police officer. He keeps us safe!",
          "police officer": "Your father is a police officer. He keeps us safe!"
        },
        ack: "Cool! That's an important job.",
        skipNote: "不想说也没关系，可以点“跳过这一题”。"
      },
      {
        kind: "open",
        q: "What does your mother do?",
        zh: "你妈妈做什么工作？",
        keywords: JOB_WORDS,
        extract: { slot: "motherJob", map: JOBS },
        hint: "She is a ...",
        sample: "She is a teacher.",
        responses: {
          doctor: "Your mother is a doctor. That's a very important job!",
          teacher: "Your mother is a teacher. She must be very kind!",
          nurse: "Your mother is a nurse. She helps people!",
          cook: "Your mother is a cook. That sounds delicious!",
          farmer: "Your mother is a farmer. She works very hard!",
          worker: "Your mother is a worker. She works hard!",
          engineer: "Your mother is an engineer. How cool!",
          police: "Your mother is a police officer. She keeps us safe!"
        },
        ack: "That's a very important job.",
        skipNote: "不想说也没关系，可以点“跳过这一题”。"
      },
      {
        kind: "open",
        q: "What do you want to be?",
        zh: "你长大想做什么？",
        keywords: JOB_WORDS,
        extract: { slot: "wantJob", map: JOBS },
        hint: "I want to be a ...",
        sample: "I want to be a doctor.",
        responses: {
          doctor: "A doctor! How wonderful!",
          teacher: "A teacher! That's a great job!",
          cook: "A cook! Yum!",
          farmer: "A farmer! That's a great job!",
          police: "A police officer! How cool!",
          engineer: "An engineer! That's amazing!",
          scientist: "A scientist! How exciting!",
          artist: "An artist! That's creative!",
          "football player": "A football player! How exciting!"
        },
        ack: "What a great dream!"
      },
      {
        kind: "open",
        q: (s) => s.wantJob ? `Why do you want to be ${s.wantJob}?` : "Why do you want to do that job?",
        zh: "你为什么想做这份工作？",
        keywords: ["because", "help", "people", "like", "love", "save", "teach", "fun", "interesting", "good", "kind", "care", "make", "money"],
        hint: "Because I want to ...",
        sample: "Because I want to help people.",
        responses: {
          help: "You want to help people. That's very kind!",
          people: "You want to help people. That's very kind!",
          save: "You want to help people. That's wonderful!",
          teach: "You want to teach. That's a great reason!",
          fun: "Because it's fun. That's a good reason!",
          interesting: "Because it's interesting. Nice!",
          kind: "You want to be kind and helpful. Wonderful!"
        },
        ack: "That's a good reason. Follow your dream!"
      }
    ]
  },
  {
    id: "family", en: "Meet my family", zh: "我的家人", emoji: "👨‍👩‍👧",
    tint: "#FFE9E5", accent: "#EF6B6B", intro: "Let's talk about family!",
    questions: [
      {
        kind: "open",
        q: "How many people are there in your family?",
        zh: "你家有几口人？",
        keywords: ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "people", "family"],
        hint: "There are ... people in my family.",
        sample: "There are four people in my family.",
        responses: {
          one: "One? That's a small family!",
          two: "Two people. Everyone needs a friend!",
          three: "Three people. That's a lovely family!",
          four: "Four people. That's a lovely family!",
          five: "Five people. That's a big, happy family!",
          six: "Six people. Your home must be full of fun!",
          seven: "Seven people. What a big family!"
        },
        ack: "That's a lovely family!"
      },
      {
        kind: "open",
        q: "Who is in your family?",
        zh: "你家里有哪些人？",
        keywords: ["father", "mother", "dad", "mum", "mom", "brother", "sister", "grandfather", "grandmother", "grandpa", "grandma", "aunt", "uncle", "cousin", "baby", "me", "parents"],
        hint: "There are my ..., my ... and me.",
        sample: "There are my father, my mother, my sister and me.",
        responses: {
          grandfather: "Your grandfather is in your family. How nice!",
          grandmother: "Your grandmother is in your family. How nice!",
          brother: "You have a brother. That's fun!",
          sister: "You have a sister. That's fun!",
          aunt: "Your aunt is in your family. How nice!",
          uncle: "Your uncle is in your family. How nice!",
          cousin: "You have a cousin. That's fun!",
          baby: "A baby in the family! How sweet!"
        },
        ack: "What a nice family!"
      },
      {
        kind: "open",
        q: "What do you do with your family on weekends?",
        zh: "周末你和家人一起做什么？",
        keywords: ["play", "read", "watch", "cook", "go", "visit", "park", "shop", "eat", "clean", "walk", "help", "games", "movies", "tv", "homework", "together"],
        hint: "We ... together.",
        sample: "We go to the park and play football.",
        responses: {
          play: "Playing together is fun!",
          cook: "Cooking together is fun!",
          park: "Going to the park sounds lovely!",
          visit: "Visiting family is nice.",
          eat: "Eating together is wonderful!",
          watch: "Watching together is fun!"
        },
        ack: "That sounds like a happy weekend!"
      },
      {
        kind: "open",
        q: "What do you do on your birthday?",
        zh: "你生日的时候做什么？",
        keywords: ["cake", "candle", "candles", "wish", "party", "sing", "gift", "presents", "friends", "family", "birthday", "eat", "happy"],
        hint: "I eat cake and ...",
        sample: "I eat cake and make a wish.",
        responses: {
          cake: "Birthday cake is delicious!",
          wish: "Making a wish is fun!",
          party: "A birthday party is fun!",
          sing: "Singing the birthday song is fun!",
          gift: "Birthday gifts are exciting!",
          presents: "Birthday presents are exciting!",
          friends: "Celebrating with friends is fun!"
        },
        ack: "Happy birthday! That sounds fun."
      }
    ]
  },
  {
    id: "me", en: "More about me", zh: "关于我", emoji: "🌟",
    tint: "#FFF5CC", accent: "#D8A519", intro: "Let's talk about you!",
    questions: [
      {
        kind: "yesno",
        q: "Do you live near your school?",
        zh: "你住在学校附近吗？",
        keywords: ["yes", "no", "near", "far", "close"],
        hint: "Yes, I do. / No, I don't.",
        sample: "Yes, I do. I live near my school.",
        responses: {
          yes: "You live near your school. That's convenient!",
          no: "You live far from school. Do you take a bus?"
        },
        ack: "That's good to know."
      },
      {
        kind: "open",
        q: "What is near your home?",
        zh: "你家附近有什么？",
        keywords: ["school", "park", "library", "shop", "hospital", "garden", "restaurant", "supermarket", "bus stop", "bank", "river", "mountain", "zoo"],
        hint: "There is a ... near my home.",
        sample: "There is a park near my home.",
        responses: {
          school: "A school near your home. That's convenient!",
          park: "A park near your home. That's lovely!",
          library: "A library near your home. How nice!",
          shop: "A shop near your home. That's handy!",
          hospital: "A hospital near your home. That's good.",
          garden: "A garden near your home. How lovely!"
        },
        ack: "That's a nice place to live."
      },
      {
        kind: "open",
        q: "Tell me about your best friend.",
        zh: "说说你最好的朋友。",
        keywords: ["friend", "tall", "short", "kind", "friendly", "funny", "old", "name", "he", "she", "like", "likes", "good", "nice"],
        hint: "My best friend is ... He/She is ...",
        sample: "My best friend is Lily. She is tall and kind.",
        responses: {
          tall: "Your friend is tall. Nice!",
          short: "Your friend is short. Cute!",
          kind: "Your friend is kind. That's wonderful!",
          friendly: "Your friend is friendly. That's lovely!",
          funny: "Your friend is funny. That's fun!"
        },
        ack: "Your friend sounds lovely."
      },
      {
        kind: "open",
        q: "How old are you?",
        zh: "你几岁了？",
        keywords: ["nine", "ten", "eleven", "eight", "years", "old"],
        hint: "I'm ... years old.",
        sample: "I'm ten years old.",
        responses: {
          eight: "You are eight. You're growing up!",
          nine: "You are nine. You're growing up!",
          ten: "You are ten. You're growing up!",
          eleven: "You are eleven. You're growing up!"
        },
        ack: "Thank you for telling me."
      }
    ]
  },
  {
    id: "freetalk", en: "Free talk", zh: "轻松聊", emoji: "💬",
    tint: "#E5F9F5", accent: "#17A89A", intro: "Let's have a little chat!",
    free: true,
    questions: [
      {
        kind: "open",
        q: "Hi! How are you today?",
        zh: "你今天怎么样？",
        keywords: ["fine", "good", "great", "happy", "okay", "ok", "tired", "sad", "well", "not", "excited"],
        hint: "I'm fine, thank you. / I'm happy.",
        sample: "I'm fine, thank you.",
        responses: {
          fine: "I'm glad to hear that!",
          happy: "I'm happy to hear that!",
          great: "That's wonderful!",
          tired: "You're tired. Take a little rest. Good job today!",
          sad: "I'm sorry to hear that. Maybe talking can help a little.",
          good: "That's good to hear!"
        },
        ack: "I'm happy to talk with you today!"
      },
      {
        kind: "open",
        q: "What did you do after school today?",
        zh: "今天放学后你做了什么？",
        keywords: ["play", "played", "read", "homework", "watch", "watched", "draw", "drew", "sing", "sang", "run", "ran", "eat", "ate", "sleep", "slept", "game", "games", "tv", "book", "books", "friend", "friends"],
        hint: "After school, I ...",
        sample: "After school, I played football with my friends.",
        responses: {
          homework: "You did your homework. Good job!",
          play: "You played. That's fun!",
          played: "You played. That's fun!",
          read: "You read a book. Reading is great!",
          watch: "You watched something. That's relaxing!",
          watched: "You watched something. That's relaxing!",
          draw: "You drew a picture. How creative!",
          drew: "You drew a picture. How creative!"
        },
        ack: "That sounds nice."
      },
      {
        kind: "open",
        q: "What do you like to do on weekends?",
        zh: "周末你喜欢做什么？",
        keywords: ["play", "read", "watch", "draw", "sing", "dance", "cook", "park", "football", "basketball", "game", "games", "books", "movies", "friends", "family"],
        hint: "I like to ... on weekends.",
        sample: "I like to read books and play with my friends.",
        responses: {
          read: "Reading on weekends is lovely!",
          play: "Playing on weekends is fun!",
          draw: "Drawing on weekends is creative!",
          park: "Going to the park is fun!",
          cook: "Cooking is fun!",
          friends: "Spending time with friends is fun!"
        },
        ack: "That sounds like a nice weekend."
      },
      {
        kind: "open",
        q: "Tell me something about your favourite food.",
        zh: "说说你最喜欢的食物。",
        keywords: ["rice", "noodles", "egg", "eggs", "apple", "banana", "chicken", "beef", "fish", "milk", "bread", "cake", "ice cream", "dumplings", "soup", "vegetables", "fruit", "pizza", "hamburger", "delicious"],
        hint: "My favourite food is ... It's ...",
        sample: "My favourite food is noodles. They are delicious.",
        responses: {
          rice: "Rice is delicious!",
          noodles: "Noodles are delicious!",
          egg: "Eggs are good for you!",
          apple: "Apples are sweet and healthy!",
          banana: "Bananas are sweet!",
          chicken: "Chicken is delicious!",
          ice: "Ice cream is a treat!",
          cake: "Cake is a nice treat!",
          dumplings: "Dumplings are delicious!",
          pizza: "Pizza is a treat!",
          delicious: "Yum! It sounds delicious!"
        },
        ack: "Yum! That sounds delicious."
      }
    ]
  }
];

const TUTOR_SETTINGS = {
  thinkTime: 8,
  rate: 0.85
};
