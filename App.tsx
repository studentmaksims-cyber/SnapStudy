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
  )
};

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

export default function App() {
  const [activeTab, setActiveTab] = useState<'study' | 'chat' | 'visualize'>('study');
  
  // Study State
  const [gradeLevel, setGradeLevel] = useState<GradeLevel>(GradeLevel.High);
  const [studyContent, setStudyContent] = useState('');
  const [studyImage, setStudyImage] = useState<string | null>(null);
  const [learningPack, setLearningPack] = useState<LearningPack | null>(null);
  const [isGeneratingPack, setIsGeneratingPack] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Chat State
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    { role: 'model', text: "Hi! I'm your StudySnap Tutor. Ask me anything about your studies!" }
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
      const model = ai.models.getGenerativeModel({ 
        model: 'gemini-2.5-flash',
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema: LEARNING_PACK_SCHEMA
        },
        systemInstruction: "You are an expert educational AI helper for StudySnap. Create structured learning content suitable for students."
      });

      const promptText = `I am developing the StudySnap learning app. Generate a complete “Learning Pack” for GRADE LEVEL: ${gradeLevel}.
      
      CONTENT CONTEXT:
      ${studyContent}

      Instructions:
      1. SIMPLE EXPLANATION: Clear, easy-to-understand language suitable for a student in ${gradeLevel}.
      2. SHORT SUMMARY (60–120 words): A brief recap of important info.
      3. PRACTICE PROBLEMS (3 total): Create problems similar to the content.
      4. FLASHCARD: A single Q&A flashcard capturing the core idea.
      5. TOPIC TAG: Subject + Topic.`;

      const parts: any[] = [{ text: promptText }];
      
      if (studyImage) {
        // Extract base64 data
        const base64Data = studyImage.split(',')[1];
        parts.push({
          inlineData: {
            mimeType: "image/jpeg", 
            data: base64Data
          }
        });
      }

      const result = await model.generateContent({
        contents: { role: 'user', parts }
      });

      const text = result.response.text;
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
        chatSessionRef.current = ai.chats.create({
          model: 'gemini-3-pro-preview',
          config: {
            systemInstruction: `You are a friendly and helpful AI tutor for StudySnap. 
            Your goal is to help students of ${gradeLevel} level. 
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

  // --- Components ---

  const TabButton = ({ id, label, Icon }: any) => (
    <button
      onClick={() => setActiveTab(id)}
      className={`flex flex-col items-center justify-center w-full py-3 text-xs font-medium transition-colors ${
        activeTab === id ? 'text-indigo-600 bg-indigo-50' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
      }`}
    >
      <Icon />
      <span className="mt-1">{label}</span>
    </button>
  );

  const Flashcard = ({ data }: { data: FlashcardData }) => {
    const [flipped, setFlipped] = useState(false);
    return (
      <div 
        onClick={() => setFlipped(!flipped)}
        className="cursor-pointer perspective-1000 w-full h-48 relative group"
      >
        <div className={`w-full h-full transition-all duration-500 preserve-3d ${flipped ? 'rotate-y-180' : ''} relative`}>
          {/* Front */}
          <div className="absolute backface-hidden w-full h-full bg-white border-2 border-indigo-100 rounded-xl shadow-sm flex flex-col items-center justify-center p-6 text-center">
            <span className="text-xs font-bold text-indigo-500 mb-2 uppercase tracking-wider">Flashcard: Question</span>
            <p className="text-lg font-medium text-slate-800">{data.front}</p>
            <span className="absolute bottom-4 text-xs text-slate-400">Tap to flip</span>
          </div>
          {/* Back */}
          <div className="absolute backface-hidden w-full h-full bg-indigo-600 text-white rounded-xl shadow-md flex flex-col items-center justify-center p-6 text-center rotate-y-180">
            <span className="text-xs font-bold text-indigo-200 mb-2 uppercase tracking-wider">Answer</span>
            <p className="text-lg font-medium">{data.back}</p>
          </div>
        </div>
      </div>
    );
  };

  const PracticeProblemCard = ({ problem, index }: { problem: PracticeProblem, index: number }) => {
    const [showAnswer, setShowAnswer] = useState(false);
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-4 mb-3">
        <div className="flex items-start gap-3">
          <span className="flex-shrink-0 w-6 h-6 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center text-sm font-bold">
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
                className="text-xs font-medium text-indigo-600 hover:text-indigo-800 underline"
              >
                Reveal Answer
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between shadow-sm z-10">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-bold text-lg shadow-indigo-200 shadow-lg">S</div>
          <h1 className="font-bold text-xl text-slate-800 tracking-tight">StudySnap</h1>
        </div>
        {activeTab === 'study' && (
          <div className="relative">
            <select 
              value={gradeLevel}
              onChange={(e) => setGradeLevel(e.target.value as GradeLevel)}
              className="appearance-none bg-slate-100 border-none text-xs font-medium text-slate-700 py-1.5 pl-3 pr-8 rounded-full focus:ring-2 focus:ring-indigo-500 cursor-pointer"
            >
              {Object.values(GradeLevel).map(g => <option key={g} value={g}>{g}</option>)}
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
                    className="w-full h-32 p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none mb-3"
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
                      className={`flex-1 py-2.5 bg-indigo-600 text-white rounded-lg font-medium text-sm shadow-md shadow-indigo-200 hover:bg-indigo-700 flex items-center justify-center gap-2 transition-all ${isGeneratingPack ? 'opacity-70 cursor-wait' : ''}`}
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
                
                <div className="text-center">
                  <p className="text-xs text-slate-400">Powered by Gemini 2.5 Flash</p>
                </div>
              </div>
            )}

            {/* Results Section */}
            {learningPack && (
              <div className="space-y-6 animate-fade-in">
                <div className="flex items-center justify-between">
                  <span className="px-3 py-1 bg-indigo-100 text-indigo-700 rounded-full text-xs font-semibold tracking-wide uppercase">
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
                  <Flashcard data={learningPack.flashcard} />
                </section>

                <section>
                  <h2 className="text-lg font-bold text-slate-800 mb-3">Practice Problems</h2>
                  <div>
                    {learningPack.practiceProblems.map((prob, i) => (
                      <PracticeProblemCard key={i} problem={prob} index={i} />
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
                        ? 'bg-indigo-600 text-white rounded-tr-none' 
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
                  className="flex-1 bg-slate-50 border border-slate-200 rounded-full px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button 
                  type="submit"
                  disabled={!chatInput.trim() || isChatting}
                  className="w-11 h-11 bg-indigo-600 text-white rounded-full flex items-center justify-center hover:bg-indigo-700 disabled:opacity-50 shadow-md"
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
                  <div className="w-16 h-16 bg-pink-100 text-pink-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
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
                    className="w-full mt-2 py-3 bg-pink-600 text-white rounded-lg font-medium text-sm hover:bg-pink-700 disabled:opacity-50 shadow-md shadow-pink-100 flex items-center justify-center gap-2"
                  >
                    {isGeneratingImage ? 'Creating...' : 'Generate Image'}
                  </button>
                </div>

                {generatedImage && (
                  <div className="bg-white p-3 rounded-2xl shadow-lg border border-slate-200 animate-scale-up">
                    <img src={generatedImage} alt="Generated" className="w-full rounded-lg" />
                    <a href={generatedImage} download="studysnap-image.jpg" className="block text-center mt-2 text-xs text-slate-500 hover:text-pink-600">Download Image</a>
                  </div>
                )}
             </div>
          </div>
        )}

      </main>

      {/* Navigation Bar */}
      <nav className="bg-white border-t border-slate-200 flex justify-around pb-safe pt-1 fixed bottom-0 w-full z-20">
        <TabButton id="study" label="Study" Icon={Icons.BookOpen} />
        <TabButton id="chat" label="Tutor" Icon={Icons.MessageCircle} />
        <TabButton id="visualize" label="Visuals" Icon={Icons.Image} />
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