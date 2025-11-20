import React, { useState, useRef, useEffect } from 'react';
import { GoogleGenAI, Type, Schema } from "@google/genai";
import { GradeLevel, LearningPack, ChatMessage, FlashcardData, PracticeProblem } from './types';

// --- Icons (Simple SVGs) ---
const Icons = {
  BookOpen: () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>
  ),
  MessageCircle: () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
  ),
  Image: () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>
  ),
  Camera: () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>
  ),
  Send: () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>
  ),
  RotateCw: () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/></svg>
  ),
  Check: () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
  ),
  ChevronDown: () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
  ),
  Settings: () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
  )
};

const StudySnapLogo = () => (
  <svg width="36" height="36" viewBox="0 0 100 110" fill="none" xmlns="http://www.w3.org/2000/svg" className="drop-shadow-sm">
    {/* Outer Shield Shape */}
    <path d="M50 105C50 105 5 85 5 30V10H95V30C95 85 50 105 50 105Z" fill="#1e293b" stroke="#1e293b" strokeWidth="4"/>
    
    {/* Inner Mask for Quadrants */}
    <mask id="shield-mask">
        <path d="M50 101C50 101 9 82 9 32V14H91V32C91 82 50 101 50 101Z" fill="white"/>
    </mask>
    
    <g mask="url(#shield-mask)">
        {/* Quadrant Backgrounds */}
        <rect x="0" y="0" width="50" height="55" fill="#7dd3fc" /> {/* TL Blue */}
        <rect x="50" y="0" width="50" height="55" fill="#fbbf24" /> {/* TR Gold */}
        <rect x="0" y="55" width="50" height="55" fill="#fbbf24" /> {/* BL Gold */}
        <rect x="50" y="55" width="50" height="55" fill="#7dd3fc" /> {/* BR Blue */}
        
        {/* Cross Dividers */}
        <rect x="48" y="0" width="4" height="110" fill="#1e293b" />
        <rect x="0" y="53" width="100" height="4" fill="#1e293b" />

        {/* Icons - Simplified Representations */}
        {/* Globe TL */}
        <circle cx="27" cy="30" r="10" fill="#1e3a8a" fillOpacity="0.8" />
        <path d="M27 20V40 M17 30H37" stroke="white" strokeWidth="1" opacity="0.5"/>
        
        {/* Music/Art TR */}
        <path d="M70 22V35C70 35 66 35 66 35" stroke="#1e3a8a" strokeWidth="3" strokeLinecap="round"/>
        <path d="M78 28L65 40" stroke="#1e3a8a" strokeWidth="2" strokeLinecap="round" opacity="0.6"/>

        {/* Book BL */}
        <rect x="16" y="70" width="18" height="14" rx="1" fill="#1e3a8a" fillOpacity="0.8" />
        <path d="M18 70V84 M25 70V84" stroke="white" strokeWidth="1" opacity="0.5"/>

        {/* Plant BR */}
        <path d="M75 85C75 75 75 70 75 70" stroke="#1e3a8a" strokeWidth="3" strokeLinecap="round"/>
        <path d="M75 85C80 80 85 75 85 75" stroke="#1e3a8a" strokeWidth="3" strokeLinecap="round" opacity="0.6"/>
        <path d="M75 85C70 80 65 75 65 75" stroke="#1e3a8a" strokeWidth="3" strokeLinecap="round" opacity="0.6"/>
    </g>
  </svg>
);

// --- Configuration ---
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const LEARNING_PACK_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    topic: { type: Type.STRING, description: "The subject and specific topic" },
    simpleExplanation: { type: Type.STRING, description: "Clear, student-friendly explanation" },
    shortSummary: { type: Type.STRING, description: "Brief recap (60-120 words)" },
    practiceProblems: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          question: { type: Type.STRING },
          answer: { type: Type.STRING }
        }
      }
    },
    flashcard: {
      type: Type.OBJECT,
      properties: {
        front: { type: Type.STRING, description: "Question or Term" },
        back: { type: Type.STRING, description: "Answer or Definition" }
      }
    }
  },
  required: ["topic", "simpleExplanation", "shortSummary", "practiceProblems", "flashcard"]
};

// --- Components ---

const Flashcard: React.FC<{ data: FlashcardData, theme: string }> = ({ data, theme }) => {
  const [flipped, setFlipped] = useState(false);
  return (
    <div 
      onClick={() => setFlipped(!flipped)}
      className="cursor-pointer perspective-1000 w-full h-48 relative group"
    >
      <div className={`w-full h-full transition-all duration-500 preserve-3d ${flipped ? 'rotate-y-180' : ''} relative`}>
        {/* Front */}
        <div className={`absolute backface-hidden w-full h-full bg-white border-2 border-${theme}-100 rounded-xl shadow-sm flex flex-col items-center justify-center p-6 text-center`}>
          <span className={`text-xs font-bold text-${theme}-500 mb-2 uppercase tracking-wider`}>Flashcard: Question</span>
          <p className="text-lg font-medium text-slate-800">{data.front}</p>
          <span className="absolute bottom-4 text-xs text-slate-400">Tap to flip</span>
        </div>
        {/* Back */}
        <div className={`absolute backface-hidden w-full h-full bg-${theme}-600 text-white rounded-xl shadow-md flex flex-col items-center justify-center p-6 text-center rotate-y-180`}>
          <span className={`text-xs font-bold text-${theme}-200 mb-2 uppercase tracking-wider`}>Answer</span>
          <p className="text-lg font-medium">{data.back}</p>
        </div>
      </div>
    </div>
  );
};

const PracticeProblemCard: React.FC<{ problem: PracticeProblem, index: number, theme: string }> = ({ problem, index, theme }) => {
  const [showAnswer, setShowAnswer] = useState(false);
  return (
    <div className="bg-white border border-slate-200 rounded-lg p-4 mb-3">
      <div className="flex items-start gap-3">
        <span className={`flex-shrink-0 w-6 h-6 rounded-full bg-${theme}-100 text-${theme}-600 flex items-center justify-center text-sm font-bold`}>
          {index + 1}
        </span>
        <div className="flex-1">
          <p className="text-slate-800 font-medium mb-2">{problem.question}</p>
          {showAnswer ? (
            <div className="bg-green-50 text-green-800 p-3 rounded text-sm animate-fade-in">
              <strong>Answer:</strong> {problem.answer}
            </div>
          ) : (
            <button 
              onClick={() => setShowAnswer(true)}
              className={`text-xs font-medium text-${theme}-600 hover:text-${theme}-800 underline`}
            >
              Reveal Answer
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

const THEME_COLORS = [
  { id: 'indigo', name: 'Indigo', class: 'bg-indigo-600' },
  { id: 'blue', name: 'Blue', class: 'bg-blue-600' },
  { id: 'emerald', name: 'Emerald', class: 'bg-emerald-600' },
  { id: 'rose', name: 'Rose', class: 'bg-rose-600' },
  { id: 'violet', name: 'Violet', class: 'bg-violet-600' },
  { id: 'amber', name: 'Amber', class: 'bg-amber-600' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<'study' | 'chat' | 'visualize' | 'settings'>('study');
  const [theme, setTheme] = useState('indigo'); // Default theme
  
  // Study State
  const [gradeLevel, setGradeLevel] = useState<GradeLevel>(GradeLevel.Year9);
  const [studyContent, setStudyContent] = useState('');
  const [studyImage, setStudyImage] = useState<string | null>(null);
  const [learningPack, setLearningPack] = useState<LearningPack | null>(null);
  const [isGeneratingPack, setIsGeneratingPack] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Chat State
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    { role: 'model', text: "Hi! I'm your StudySnapy Tutor. Ask me anything about your studies at Siripanya!" }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [isChatting, setIsChatting] = useState(false);
  const chatSessionRef = useRef<any>(null);

  // Visuals State
  const [imagePrompt, setImagePrompt] = useState('');
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);

  // --- Handlers: Study ---

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setStudyImage(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const generateLearningPack = async () => {
    if (!studyContent && !studyImage) return;
    setIsGeneratingPack(true);
    setLearningPack(null);

    try {
      // Determine Curriculum Context for Siripanya International School (follows British Curriculum)
      let keyStageContext = "Siripanya International School (Koh Phangan) curriculum (based on British National Curriculum)";
      if (gradeLevel === GradeLevel.Year1 || gradeLevel === GradeLevel.Year2) {
        keyStageContext += " - Key Stage 1 (KS1)";
      } else if ([GradeLevel.Year3, GradeLevel.Year4, GradeLevel.Year5, GradeLevel.Year6].includes(gradeLevel)) {
        keyStageContext += " - Key Stage 2 (KS2)";
      } else {
        keyStageContext += " - Key Stage 3 (KS3)";
      }

      const promptText = `I am developing the StudySnap learning app. Generate a complete “Learning Pack” for GRADE LEVEL: ${gradeLevel} (${keyStageContext}).
      
      CONTENT CONTEXT:
      ${studyContent}

      Instructions:
      1. CURRICULUM ALIGNMENT: Strictly follow the ${keyStageContext} standards. Use British English spelling and terminology (e.g., Maths instead of Math, Colour instead of Color).
      2. SIMPLE EXPLANATION: Clear, easy-to-understand language suitable for a student in ${gradeLevel}.
      3. SHORT SUMMARY (60–120 words): A brief recap of important info.
      4. PRACTICE PROBLEMS (3 total): Create problems similar to the content.
      5. FLASHCARD: A single Q&A flashcard capturing the core idea.
      6. TOPIC TAG: Subject + Topic.`;

      let parts: any[] = [];
      
      if (studyImage) {
        // Extract base64 data and mime type properly
        const match = studyImage.match(/^data:(.+);base64,(.+)$/);
        const mimeType = match ? match[1] : "image/jpeg";
        const base64Data = match ? match[2] : studyImage.split(',')[1];

        parts.push({
          inlineData: {
            mimeType: mimeType, 
            data: base64Data
          }
        });
      }
      
      parts.push({ text: promptText });

      const result = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts },
        config: {
          responseMimeType: "application/json",
          responseSchema: LEARNING_PACK_SCHEMA,
          systemInstruction: "You are an expert educational AI helper for StudySnapy, designed for students at Siripanya International School (Koh Phangan). Create structured learning content strictly adhering to their British-based curriculum and British English."
        }
      });

      const text = result.text;
      if (text) {
        setLearningPack(JSON.parse(text));
      }
    } catch (error) {
      console.error("Error generating pack:", error);
      alert("Failed to generate learning pack. Please try again.");
    } finally {
      setIsGeneratingPack(false);
    }
  };

  // --- Handlers: Chat ---

  const sendMessage = async () => {
    if (!chatInput.trim()) return;
    
    const userMsg: ChatMessage = { role: 'user', text: chatInput };
    setChatMessages(prev => [...prev, userMsg]);
    setChatInput('');
    setIsChatting(true);

    try {
      if (!chatSessionRef.current) {
        // Determine context for chat
        let keyStageContext = "Siripanya International School (Koh Phangan) curriculum";
        if (gradeLevel === GradeLevel.Year1 || gradeLevel === GradeLevel.Year2) {
           keyStageContext += " (Key Stage 1 - British Curriculum)";
        } else if ([GradeLevel.Year3, GradeLevel.Year4, GradeLevel.Year5, GradeLevel.Year6].includes(gradeLevel)) {
           keyStageContext += " (Key Stage 2 - British Curriculum)";
        } else {
           keyStageContext += " (Key Stage 3 - British Curriculum)";
        }

        chatSessionRef.current = ai.chats.create({
          model: 'gemini-2.5-flash', // Optimized for speed
          config: {
            thinkingConfig: { thinkingBudget: 0 }, // Zero budget = minimal thinking pause
            systemInstruction: `You are a friendly and helpful AI tutor for StudySnapy, assisting a student at Siripanya International School on Koh Phangan. 
            Your goal is to help students of ${gradeLevel} level following the ${keyStageContext} standards. 
            Always use British English spelling and terminology.
            Be encouraging, clear, and concise. Use markdown for formatting.`
          }
        });
      }

      const resultStream = await chatSessionRef.current.sendMessageStream({
        message: userMsg.text
      });

      let fullResponse = "";
      setChatMessages(prev => [...prev, { role: 'model', text: "", isStreaming: true }]);

      for await (const chunk of resultStream) {
        const text = chunk.text; // Correct usage per guidelines
        fullResponse += text;
        setChatMessages(prev => {
          const newArr = [...prev];
          newArr[newArr.length - 1] = { role: 'model', text: fullResponse, isStreaming: true };
          return newArr;
        });
      }

      setChatMessages(prev => {
        const newArr = [...prev];
        newArr[newArr.length - 1] = { role: 'model', text: fullResponse, isStreaming: false };
        return newArr;
      });

    } catch (error) {
      console.error("Chat error:", error);
      setChatMessages(prev => [...prev, { role: 'model', text: "Sorry, I'm having trouble connecting right now." }]);
    } finally {
      setIsChatting(false);
    }
  };

  // --- Handlers: Visuals ---

  const generateVisual = async () => {
    if (!imagePrompt) return;
    setIsGeneratingImage(true);
    setGeneratedImage(null);

    try {
      const response = await ai.models.generateImages({
        model: 'imagen-4.0-generate-001',
        prompt: imagePrompt,
        config: {
          numberOfImages: 1,
          aspectRatio: '1:1',
          outputMimeType: 'image/jpeg'
        }
      });

      const base64ImageBytes = response.generatedImages[0].image.imageBytes;
      const imageUrl = `data:image/jpeg;base64,${base64ImageBytes}`;
      setGeneratedImage(imageUrl);

    } catch (error) {
      console.error("Image gen error:", error);
      alert("Could not generate image. Please try a different prompt.");
    } finally {
      setIsGeneratingImage(false);
    }
  };

  const TabButton = ({ id, label, Icon }: any) => (
    <button
      onClick={() => setActiveTab(id)}
      className={`flex flex-col items-center justify-center w-full py-3 text-xs font-medium transition-colors ${
        activeTab === id ? `text-${theme}-600 bg-${theme}-50` : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
      }`}
    >
      <Icon />
      <span className="mt-1">{label}</span>
    </button>
  );

  return (
    <div className="flex flex-col h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between shadow-sm z-10">
        <div className="flex items-center gap-3">
          <StudySnapLogo />
          <h1 className="font-bold text-xl text-slate-800 tracking-tight">Study Snapy</h1>
        </div>
        {(activeTab === 'study' || activeTab === 'chat') && (
          <div className="relative">
            <select 
              value={gradeLevel}
              onChange={(e) => setGradeLevel(e.target.value as GradeLevel)}
              className={`appearance-none bg-slate-100 border-none text-xs font-medium text-slate-700 py-1.5 pl-3 pr-8 rounded-full focus:ring-2 focus:ring-${theme}-500 cursor-pointer`}
            >
              {Object.values(GradeLevel).map(g => <option key={g} value={g}>{g}</option>)}
              <option value="Year 10" disabled>Year 10 (Coming Soon)</option>
            </select>
            <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-slate-500">
              <Icons.ChevronDown />
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto overflow-x-hidden relative">
        
        {/* STUDY TAB */}
        {activeTab === 'study' && (
          <div className="max-w-md mx-auto p-4 pb-24 space-y-6">
            
            {/* Input Section */}
            {!learningPack && (
              <div className="space-y-4 animate-slide-up">
                <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200">
                  <label className="block text-sm font-medium text-slate-700 mb-2">What do you want to learn?</label>
                  <textarea 
                    value={studyContent}
                    onChange={(e) => setStudyContent(e.target.value)}
                    placeholder="Paste your notes, homework question, or topic here..."
                    className={`w-full h-32 p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-${theme}-500 resize-none mb-3`}
                  />
                  
                  {/* Image Preview */}
                  {studyImage && (
                    <div className="relative mb-3 rounded-lg overflow-hidden h-32 w-full bg-black">
                       <img src={studyImage} alt="Preview" className="w-full h-full object-contain" />
                       <button 
                        onClick={() => setStudyImage(null)}
                        className="absolute top-2 right-2 bg-black/50 text-white p-1 rounded-full hover:bg-black/70"
                       >
                         ✕
                       </button>
                    </div>
                  )}

                  <div className="flex gap-2">
                    <button 
                      onClick={() => fileInputRef.current?.click()}
                      className="flex-1 py-2.5 border border-slate-200 rounded-lg text-slate-600 font-medium text-sm flex items-center justify-center gap-2 hover:bg-slate-50"
                    >
                      <Icons.Camera /> Add Photo
                    </button>
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      className="hidden" 
                      accept="image/*"
                      onChange={handleImageUpload}
                    />
                    <button 
                      onClick={generateLearningPack}
                      disabled={isGeneratingPack || (!studyContent && !studyImage)}
                      className={`flex-1 py-2.5 bg-${theme}-600 text-white rounded-lg font-medium text-sm shadow-md shadow-${theme}-200 hover:bg-${theme}-700 flex items-center justify-center gap-2 transition-all ${isGeneratingPack ? 'opacity-70 cursor-wait' : ''}`}
                    >
                      {isGeneratingPack ? (
                        <>
                          <Icons.RotateCw /> Generating...
                        </>
                      ) : (
                        <>Snap & Learn</>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Results Section */}
            {learningPack && (
              <div className="space-y-6 animate-fade-in">
                <div className="flex items-center justify-between">
                  <span className={`px-3 py-1 bg-${theme}-100 text-${theme}-700 rounded-full text-xs font-semibold tracking-wide uppercase`}>
                    {learningPack.topic}
                  </span>
                  <button 
                    onClick={() => setLearningPack(null)}
                    className="text-slate-400 text-xs hover:text-slate-600 underline"
                  >
                    New Snap
                  </button>
                </div>

                <section>
                  <h2 className="text-lg font-bold text-slate-800 mb-3 flex items-center gap-2">
                    <Icons.BookOpen /> Simple Explanation
                  </h2>
                  <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 leading-relaxed text-slate-700">
                    {learningPack.simpleExplanation}
                  </div>
                </section>

                <section>
                  <h2 className="text-lg font-bold text-slate-800 mb-3">Summary</h2>
                  <div className="bg-amber-50 p-5 rounded-xl border border-amber-100 text-amber-900 text-sm leading-relaxed">
                    {learningPack.shortSummary}
                  </div>
                </section>

                <section>
                  <h2 className="text-lg font-bold text-slate-800 mb-3">Flashcard Review</h2>
                  <Flashcard data={learningPack.flashcard} theme={theme} />
                </section>

                <section>
                  <h2 className="text-lg font-bold text-slate-800 mb-3">Practice Problems</h2>
                  <div>
                    {learningPack.practiceProblems.map((prob, i) => (
                      <PracticeProblemCard key={i} problem={prob} index={i} theme={theme} />
                    ))}
                  </div>
                </section>
              </div>
            )}
          </div>
        )}

        {/* CHAT TAB */}
        {activeTab === 'chat' && (
          <div className="flex flex-col h-full">
            <div className="flex-1 overflow-y-auto p-4 space-y-4 pb-24">
              {chatMessages.map((msg, idx) => (
                <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div 
                    className={`max-w-[85%] p-3.5 rounded-2xl text-sm leading-relaxed shadow-sm ${
                      msg.role === 'user' 
                        ? `bg-${theme}-600 text-white rounded-tr-none` 
                        : 'bg-white border border-slate-200 text-slate-800 rounded-tl-none'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              ))}
              {isChatting && !chatMessages[chatMessages.length - 1]?.isStreaming && (
                <div className="flex justify-start">
                  <div className="bg-slate-100 p-3 rounded-2xl rounded-tl-none text-slate-500 text-xs animate-pulse">
                    Thinking...
                  </div>
                </div>
              )}
            </div>
            <div className="absolute bottom-0 left-0 right-0 p-4 bg-white border-t border-slate-200 bottom-nav-padding">
              <form 
                onSubmit={(e) => { e.preventDefault(); sendMessage(); }}
                className="flex gap-2 max-w-md mx-auto"
              >
                <input 
                  type="text" 
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Ask a question..."
                  className={`flex-1 bg-slate-50 border border-slate-200 rounded-full px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-${theme}-500`}
                />
                <button 
                  type="submit"
                  disabled={!chatInput.trim() || isChatting}
                  className={`w-11 h-11 bg-${theme}-600 text-white rounded-full flex items-center justify-center hover:bg-${theme}-700 disabled:opacity-50 shadow-md`}
                >
                  <Icons.Send />
                </button>
              </form>
            </div>
          </div>
        )}

        {/* VISUALIZE TAB */}
        {activeTab === 'visualize' && (
          <div className="max-w-md mx-auto p-4 h-full flex flex-col items-center justify-center pb-20">
             <div className="w-full space-y-6">
                <div className="text-center space-y-2">
                  <div className={`w-16 h-16 bg-${theme}-100 text-${theme}-600 rounded-2xl flex items-center justify-center mx-auto mb-4`}>
                    <Icons.Image />
                  </div>
                  <h2 className="text-2xl font-bold text-slate-800">AI Visualizer</h2>
                  <p className="text-slate-500 text-sm">Generate diagrams, illustrations, or scenes to help you study.</p>
                </div>

                <div className="bg-white p-2 rounded-xl shadow-sm border border-slate-200">
                  <textarea 
                    value={imagePrompt}
                    onChange={(e) => setImagePrompt(e.target.value)}
                    placeholder="Describe what you want to see (e.g., 'A diagram of a plant cell' or 'Ancient Rome city center')"
                    className="w-full h-24 p-3 bg-slate-50 rounded-lg text-sm focus:outline-none resize-none"
                  />
                  <button 
                    onClick={generateVisual}
                    disabled={isGeneratingImage || !imagePrompt}
                    className={`w-full mt-2 py-3 bg-${theme}-600 text-white rounded-lg font-medium text-sm hover:bg-${theme}-700 disabled:opacity-50 shadow-md shadow-${theme}-100 flex items-center justify-center gap-2`}
                  >
                    {isGeneratingImage ? 'Creating...' : 'Generate Image'}
                  </button>
                </div>

                {generatedImage && (
                  <div className="bg-white p-3 rounded-2xl shadow-lg border border-slate-200 animate-scale-up">
                    <img src={generatedImage} alt="Generated" className="w-full rounded-lg" />
                    <a href={generatedImage} download="studysnap-image.jpg" className={`block text-center mt-2 text-xs text-slate-500 hover:text-${theme}-600`}>Download Image</a>
                  </div>
                )}
             </div>
          </div>
        )}

        {/* SETTINGS TAB */}
        {activeTab === 'settings' && (
          <div className="max-w-md mx-auto p-6 space-y-8 pb-24 animate-fade-in">
            <div className="space-y-2">
              <h2 className="text-2xl font-bold text-slate-800">Settings</h2>
              <p className="text-slate-500 text-sm">Customize your StudySnapy experience.</p>
            </div>

            <section>
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">App Color Theme</h3>
              <div className="grid grid-cols-3 gap-4">
                {THEME_COLORS.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setTheme(c.id)}
                    className={`relative h-20 rounded-xl border-2 flex flex-col items-center justify-center gap-2 transition-all ${
                      theme === c.id 
                        ? `border-${c.id}-500 bg-${c.id}-50 text-${c.id}-700` 
                        : 'border-slate-100 hover:border-slate-300 text-slate-600'
                    }`}
                  >
                    <div className={`w-8 h-8 rounded-full ${c.class} shadow-sm flex items-center justify-center`}>
                      {theme === c.id && <div className="text-white"><Icons.Check /></div>}
                    </div>
                    <span className="text-xs font-medium">{c.name}</span>
                  </button>
                ))}
              </div>
            </section>
            
          </div>
        )}

      </main>

      {/* Navigation Bar */}
      <nav className="bg-white border-t border-slate-200 flex justify-around pb-safe pt-1 fixed bottom-0 w-full z-20">
        <TabButton id="study" label="Study" Icon={Icons.BookOpen} />
        <TabButton id="chat" label="Tutor" Icon={Icons.MessageCircle} />
        <TabButton id="visualize" label="Visuals" Icon={Icons.Image} />
        <TabButton id="settings" label="Settings" Icon={Icons.Settings} />
      </nav>
      <style>{`
        .bottom-nav-padding { padding-bottom: 5rem; }
        .perspective-1000 { perspective: 1000px; }
        .preserve-3d { transform-style: preserve-3d; }
        .backface-hidden { backface-visibility: hidden; }
        .rotate-y-180 { transform: rotateY(180deg); }
        @keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slide-up { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        @keyframes scale-up { from { transform: scale(0.9); opacity: 0; } to { transform: scale(1); opacity: 1; } }
        .animate-fade-in { animation: fade-in 0.4s ease-out; }
        .animate-slide-up { animation: slide-up 0.5s ease-out; }
        .animate-scale-up { animation: scale-up 0.3s ease-out; }
      `}</style>
    </div>
  );
}