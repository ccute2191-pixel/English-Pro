import { collection, addDoc, serverTimestamp, getDocs, query, limit } from 'firebase/firestore';
import { db } from '../firebase';
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const initialLessons = [
  {
    title: "Basic Greetings",
    description: "Learn how to say hello and introduce yourself.",
    level: "Beginner",
    category: "General",
    content: "In English, we use 'Hello' or 'Hi' to greet people. \n\nExample: \n'Hello, my name is John.' \n'Hi, I am Sarah.' \n\nYou can also ask 'How are you?' to start a conversation.",
    order: 1
  },
  {
    title: "Daily Routine",
    description: "Vocabulary for your everyday activities.",
    level: "Beginner",
    category: "Daily Life",
    content: "Talking about your daily routine helps you practice present simple tense. \n\nExample: \n'I wake up at 7 AM.' \n'I have breakfast before going to work.' \n'I usually go to the gym in the evening.'",
    order: 2
  },
  {
    title: "At the Office",
    description: "Common phrases used in a professional workplace.",
    level: "Intermediate",
    category: "Work",
    content: "Professional communication is key in an office environment. \n\nExample: \n'Could you send me the report by EOD?' \n'Let's schedule a meeting to discuss the project.' \n'I'll be out of the office next Tuesday.'",
    order: 3
  },
  {
    title: "School & Education",
    description: "Vocabulary for students and academic settings.",
    level: "Beginner",
    category: "School",
    content: "Learn how to talk about your studies and school life. \n\nExample: \n'My favorite subject is History.' \n'I have an exam tomorrow morning.' \n'The library is a great place to study.'",
    order: 4
  },
  {
    title: "Working Remotely",
    description: "Phrases for the modern remote work environment.",
    level: "Intermediate",
    category: "Work",
    content: "Remote work has its own set of vocabulary. \n\nExample: \n'You're on mute.' \n'Can everyone see my screen?' \n'Let's hop on a quick Zoom call.'",
    order: 5
  },
  {
    title: "University Life",
    description: "Advanced vocabulary for higher education.",
    level: "Advanced",
    category: "School",
    content: "Academic English is more formal and specific. \n\nExample: \n'The thesis must be submitted by the end of the semester.' \n'We need to cite our sources correctly to avoid plagiarism.' \n'The lecture hall was packed for the guest speaker.'",
    order: 6
  },
  {
    title: "Business Negotiations",
    description: "Advanced phrases for professional settings.",
    level: "Advanced",
    category: "Work",
    content: "Negotiations require precise language and polite expressions. \n\nExample: \n'We are prepared to offer a discount if you increase the order volume.' \n'I understand your position, however, we must consider the long-term implications.'",
    order: 7
  }
];

const initialSentences = [
  {
    text: "How are you doing today?",
    translation: "आज आप कैसे हैं?",
    level: "Beginner",
    category: "Social"
  },
  {
    text: "I would like to order a coffee, please.",
    translation: "कृपया, मैं एक कॉफी ऑर्डर करना चाहूंगा।",
    level: "Beginner",
    category: "Daily Life"
  },
  {
    text: "Could you please clarify the project requirements?",
    translation: "क्या आप कृपया परियोजना की आवश्यकताओं को स्पष्ट कर सकते हैं?",
    level: "Intermediate",
    category: "Work"
  },
  {
    text: "The library is located next to the main auditorium.",
    translation: "पुस्तकालय मुख्य सभागार के बगल में स्थित है।",
    level: "Beginner",
    category: "School"
  },
  {
    text: "It is essential to maintain a healthy work-life balance.",
    translation: "स्वस्थ कार्य-जीवन संतुलन बनाए रखना आवश्यक है।",
    level: "Advanced",
    category: "General"
  }
];

export async function seedLessons() {
  const lessonsCol = collection(db, 'lessons');
  const sentencesCol = collection(db, 'sentences');
  
  // Check if we already have lessons to avoid duplicates
  const existingLessons = await getDocs(query(lessonsCol, limit(1)));
  if (existingLessons.empty) {
    for (const lesson of initialLessons) {
      await addDoc(lessonsCol, {
        ...lesson,
        createdAt: serverTimestamp()
      });
    }
    console.log("Initial lessons seeded successfully!");
  }

  // Check if we already have sentences to avoid duplicates
  const existingSentences = await getDocs(query(sentencesCol, limit(1)));
  if (existingSentences.empty) {
    for (const sentence of initialSentences) {
      await addDoc(sentencesCol, {
        ...sentence,
        createdAt: serverTimestamp()
      });
    }
    console.log("Initial sentences seeded successfully!");
  }
}

export async function generateMoreLessons(count: number = 10) {
  const lessonsCol = collection(db, 'lessons');

  const prompt = `Generate ${count} English learning lessons. 
  Each lesson should be a JSON object with:
  - title: string
  - description: string
  - level: "Beginner" | "Intermediate" | "Advanced"
  - category: "Daily Life" | "Work" | "School" | "Travel" | "Social" | "General"
  - content: string (detailed explanation and examples)
  - order: number (start from 10 and increment)

  Focus on topics like: Daily routines, working in an office, remote work, school life, university studies, shopping, travel, and social interactions.
  Ensure a mix of levels and categories.
  Return ONLY a JSON array of these objects.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      }
    });
    
    const newLessons = JSON.parse(response.text);

    for (const lesson of newLessons) {
      await addDoc(lessonsCol, {
        ...lesson,
        createdAt: serverTimestamp()
      });
    }
    console.log(`${newLessons.length} new lessons generated and saved!`);
  } catch (error) {
    console.error("Error generating lessons:", error);
  }
}

export async function generateSentences(count: number = 50) {
  const sentencesCol = collection(db, 'sentences');

  const prompt = `Generate ${count} English practice sentences. 
  Each sentence should be a JSON object with:
  - text: string (the English sentence)
  - translation: string (translation to Hindi)
  - level: "Beginner" | "Intermediate" | "Advanced"
  - category: "Daily Life" | "Work" | "School" | "Travel" | "Social" | "General"

  Focus on diverse topics.
  Return ONLY a JSON array of these objects.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      }
    });
    
    const newSentences = JSON.parse(response.text);

    for (const sentence of newSentences) {
      await addDoc(sentencesCol, {
        ...sentence,
        createdAt: serverTimestamp()
      });
    }
    console.log(`${newSentences.length} new sentences generated and saved!`);
    return newSentences.length;
  } catch (error) {
    console.error("Error generating sentences:", error);
    throw error;
  }
}
