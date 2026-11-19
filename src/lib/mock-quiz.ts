import type { QuestionCount } from "./constants";
import type { GeneratedQuiz } from "./quiz-schema";
import type { Quiz } from "./types";

export const MOCK_QUESTIONS: GeneratedQuiz["questions"] = [
  {
    question: "What object did each Voyager spacecraft carry?",
    options: [
      "A gold-plated copper phonograph record",
      "A glass disc etched with binary code",
      "A silver plaque engraved with a map",
      "A magnetic tape cassette",
    ],
    correctIndex: 0,
    explanation:
      "Each probe carried a gold-plated copper phonograph record known as the Golden Record.",
  },
  {
    question: "Who chaired the committee that assembled the Golden Record?",
    options: ["Carl Sagan", "Frank Drake", "Ann Druyan", "Timothy Ferris"],
    correctIndex: 0,
    explanation:
      "The record was assembled by a committee chaired by astronomer Carl Sagan.",
  },
  {
    question: "How many languages are represented in the record's greetings?",
    options: ["55", "12", "115", "90"],
    correctIndex: 0,
    explanation:
      "The record contains greetings in 55 languages, along with 115 images.",
  },
  {
    question: "At what speed does the Golden Record play?",
    options: ["16⅔ revolutions per minute", "33⅓ revolutions per minute", "45 revolutions per minute", "78 revolutions per minute"],
    correctIndex: 0,
    explanation:
      "The record plays at 16⅔ revolutions per minute, slower than a standard LP.",
  },
  {
    question: "What can the uranium-238 on the record's cover help a finder estimate?",
    options: [
      "How long ago the record was made",
      "How far the spacecraft has traveled",
      "How hot the record has become",
      "How many stars the spacecraft has passed",
    ],
    correctIndex: 0,
    explanation:
      "Because uranium decays at a known rate, its ratio to lead can be used to estimate the record's age.",
  },
  {
    question: "Which planets did Voyager 2 visit?",
    options: [
      "Jupiter, Saturn, Uranus, and Neptune",
      "Jupiter, Saturn, and Pluto",
      "Earth, Mars, and Venus",
      "Neptune and Pluto only",
    ],
    correctIndex: 0,
    explanation:
      "Voyager 2 visited Jupiter, Saturn, Uranus, and Neptune, completing its planetary tour in 1989.",
  },
  {
    question: "When did Voyager 1 cross the heliopause?",
    options: ["2012", "1977", "1989", "2018"],
    correctIndex: 0,
    explanation:
      "Voyager 1 crossed the heliopause in 2012; Voyager 2 followed in 2018.",
  },
  {
    question: "Which Chuck Berry song is included on the Golden Record?",
    options: ["\"Johnny B. Goode\"", "\"Roll Over Beethoven\"", "\"Maybellene\"", "\"Rock and Roll Music\""],
    correctIndex: 0,
    explanation:
      "Chuck Berry's \"Johnny B. Goode\" is one of the musical selections on the record.",
  },
  {
    question: "What is the pulsar map on the cover intended to show?",
    options: [
      "The Sun's position relative to known pulsars",
      "The route the spacecraft will take",
      "The location of Earth's oceans",
      "The age of the universe",
    ],
    correctIndex: 0,
    explanation:
      "The map includes lines indicating the Sun's position relative to rapidly spinning neutron stars called pulsars.",
  },
  {
    question: "Which star is Voyager 1 expected to approach in about 40,000 years?",
    options: ["Gliese 445", "Proxima Centauri", "Sirius", "Betelgeuse"],
    correctIndex: 0,
    explanation:
      "Voyager 1 is expected to approach the star Gliese 445 in roughly 40,000 years.",
  },
  {
    question: "What is the boundary where the Sun's wind gives way to interstellar space called?",
    options: ["The heliopause", "The Kuiper Belt", "The event horizon", "The photosphere"],
    correctIndex: 0,
    explanation:
      "Voyager 1 crossed the heliopause, the boundary where the Sun's wind gives way to interstellar space, in 2012.",
  },
  {
    question: "What did NASA initially hesitate to approve for the record?",
    options: [
      "A diagram of human reproduction",
      "A recording of a heartbeat",
      "A map of the solar system",
      "A greeting in English",
    ],
    correctIndex: 0,
    explanation:
      "The record includes a diagram of human reproduction, which NASA initially hesitated to approve.",
  },
  {
    question: "How many images are on the Golden Record?",
    options: ["115", "55", "90", "12"],
    correctIndex: 0,
    explanation:
      "The final record contains 115 images, along with greetings, natural sounds, and music.",
  },
  {
    question: "Which of these natural sounds is included on the record?",
    options: ["A kiss", "A car engine", "A telephone ringing", "A factory whistle"],
    correctIndex: 0,
    explanation:
      "The record's natural sounds include thunder, surf, birds, whales, a heartbeat, and a kiss.",
  },
  {
    question: "What does the diagram engraved on the record's cover explain?",
    options: [
      "How to play the record and where it came from",
      "How to build a radio telescope",
      "How to speak English",
      "How to find the Voyager spacecraft",
    ],
    correctIndex: 0,
    explanation:
      "The cover is engraved with a diagram explaining how to play the record, along with a pulsar map showing the Sun's position.",
  },
];

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[randomIndex]] = [copy[randomIndex], copy[index]];
  }
  return copy;
}

export function mockQuiz(count: QuestionCount): Quiz {
  const selected = MOCK_QUESTIONS.slice(0, count);

  return {
    title: "Voyager's Golden Record",
    questions: selected.map((question) => {
      const correctAnswer = question.options[question.correctIndex];
      const options = shuffle(question.options);

      return {
        question: question.question,
        options,
        correctIndex: options.indexOf(correctAnswer),
        explanation: question.explanation,
      };
    }),
  };
}
