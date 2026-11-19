import type { GeneratedCourse } from "./course-schema";
import { MOCK_QUESTIONS } from "./mock-quiz";

export function mockCourse(): GeneratedCourse {
  return {
    title: "Voyager's Golden Record",
    lessons: [
      {
        title: "A message in a bottle",
        teaching:
          "In 1977, NASA launched two robotic probes, Voyager 1 and Voyager 2, on a grand tour of the outer solar system. Each spacecraft carried a gold-plated copper phonograph record known as the Golden Record. The records were intended as a message in a bottle for any civilization that might one day find them.\n\nThe record was assembled by a committee chaired by astronomer Carl Sagan. It contains 115 images, greetings in 55 languages, a selection of natural sounds, and about 90 minutes of music. The choices were debated: the final record is a compact portrait of what a small species on a small planet thought was worth saying.",
        keyPoints: [
          "Voyager 1 and Voyager 2 launched in 1977.",
          "Each probe carried a gold-plated copper Golden Record.",
          "Carl Sagan chaired the committee that assembled it.",
          "The record holds 115 images, 55 language greetings, natural sounds, and music.",
        ],
        check: {
          questions: [MOCK_QUESTIONS[0], MOCK_QUESTIONS[1]],
        },
      },
      {
        title: "Reading the cover",
        teaching:
          "The record plays at 16⅔ revolutions per minute, slower than a standard LP. Its cover is engraved with a diagram that explains how to play it and includes a map of pulsars, rapidly spinning neutron stars, with lines indicating the Sun's position relative to them.\n\nThe cover is also electroplated with a small amount of uranium-238. Because uranium decays at a known rate, a finder could compare the ratio of uranium to lead and estimate how much time had passed since the record was made. The cover is designed to be readable even without a shared language.",
        keyPoints: [
          "The record plays at 16⅔ rpm.",
          "The cover explains how to play the record.",
          "A pulsar map shows the Sun's position.",
          "Uranium-238 on the cover can be used to estimate the record's age.",
        ],
        check: {
          questions: [MOCK_QUESTIONS[4], MOCK_QUESTIONS[8]],
        },
      },
      {
        title: "The long journey",
        teaching:
          "Voyager 1 flew past Jupiter in 1979 and Saturn in 1980. Voyager 2 visited Jupiter, Saturn, Uranus, and Neptune, completing its planetary tour in 1989. Voyager 1 crossed the heliopause, the boundary where the Sun's wind gives way to interstellar space, in 2012. Voyager 2 followed in 2018.\n\nThe spacecraft will pass near other stars only after tens of thousands of years. Voyager 1 is expected to approach the star Gliese 445 in about 40,000 years. Even if no one ever finds the records, they remain a portrait of what we thought was worth saying.",
        keyPoints: [
          "Voyager 1 crossed the heliopause in 2012.",
          "Voyager 2 crossed it in 2018.",
          "Voyager 2 visited all four outer planets.",
          "Voyager 1 is expected to approach Gliese 445 in about 40,000 years.",
        ],
        check: {
          questions: [MOCK_QUESTIONS[6], MOCK_QUESTIONS[9]],
        },
      },
    ],
  };
}
