export interface TextItem {
  id: string;
  title: string;
  text: string;
}

export interface TextCategory {
  name: string;
  items: TextItem[];
}

export const textLibrary: TextCategory[] = [
  {
    name: "Beginner",
    items: [
      { id: "b1", title: "Simple Greeting", text: "Hello, my name is Bilal and I am learning English." },
      { id: "b2", title: "Weather Discussion", text: "Today is a beautiful day, the sun is shining and the birds are singing." },
      { id: "b3", title: "Daily Hobbies", text: "I like listening to music, watching movies, and reading books in my free time." }
    ]
  },
  {
    name: "Intermediate",
    items: [
      { id: "i1", title: "Technology Trends", text: "Artificial intelligence is changing the way we work, live, and communicate with each other." },
      { id: "i2", title: "Travel Goals", text: "I would love to travel around the world to discover new cultures and try delicious traditional foods." },
      { id: "i3", title: "Motivation Quote", text: "Success is not final, failure is not fatal: it is the courage to continue that counts." }
    ]
  },
  {
    name: "Advanced",
    items: [
      { id: "a1", title: "Creativity & Innovation", text: "To innovate is to see what everybody else has seen, and to think what nobody else has thought." },
      { id: "a2", title: "Philosophy of Life", text: "In the end, it is not the years in your life that count. It is the life in your years." },
      { id: "a3", title: "Economic Dynamics", text: "Global financial systems depend on stability, trust, and continuous adaptation to changing regulations." }
    ]
  },
  {
    name: "Tongue Twisters",
    items: [
      { id: "t1", title: "The Woodchuck", text: "How much wood would a woodchuck chuck if a woodchuck could chuck wood?" },
      { id: "t2", title: "Seashells", text: "She sells seashells by the seashore, and the shells she sells are seashells, I am sure." },
      { id: "t3", title: "Peter Piper", text: "Peter Piper picked a peck of pickled peppers. A peck of pickled peppers Peter Piper picked." }
    ]
  }
];
