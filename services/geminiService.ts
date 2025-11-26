import { GoogleGenAI, Type, Schema } from "@google/genai";
import { Character, Message, MessageRole, DualLayerResponse, GroupResponse, UserProfile } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Helper to reliably check for Quota/Rate Limit errors across different error formats
const isQuotaError = (error: any): boolean => {
    const errBody = typeof error === 'object' ? JSON.stringify(error) : String(error);
    const errMsg = error?.message || '';
    const combined = (errBody + errMsg).toLowerCase();
    
    return (
        combined.includes('429') || 
        combined.includes('quota') || 
        combined.includes('resource_exhausted') ||
        error?.status === 429 ||
        error?.code === 429
    );
};

// Helper for exponential backoff retry
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function retryWithBackoff<T>(
  operation: () => Promise<T>,
  retries: number = 3,
  delay: number = 2000
): Promise<T> {
  try {
    return await operation();
  } catch (error: any) {
    const isRateLimit = isQuotaError(error);
    const isServerOverload = error?.status === 503 || error?.code === 503;

    if ((isRateLimit || isServerOverload) && retries > 0) {
      // FAIL FAST: If it's explicitly a "Quota" or "Resource Exhausted" error (not just rate limit),
      // we should fail immediately to let the fallback logic (Pro -> Flash) take over,
      // instead of wasting 10+ seconds retrying on a dead key/model.
      const strErr = (JSON.stringify(error) + (error?.message || '')).toLowerCase();
      if (strErr.includes('quota') || strErr.includes('resource_exhausted')) {
         console.warn("Quota exhausted (Hard Limit). Skipping retries to trigger fallback.");
         throw error;
      }

      console.warn(`API Busy/Rate Limited. Retrying in ${delay}ms... (${retries} attempts left)`);
      await wait(delay);
      return retryWithBackoff(operation, retries - 1, delay * 2);
    }
    
    throw error;
  }
}

// Schema for Dual-Layer Communication
const dualLayerSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    thought: {
      type: Type.STRING,
      description: "The character's inner monologue, hidden from the user initially but revealed via UI.",
    },
    speech: {
      type: Type.STRING,
      description: "The character's spoken dialogue.",
    },
  },
  required: ["thought", "speech"],
};

// Schema for Group Chat Orchestrator
const groupResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    nextSpeakerId: {
      type: Type.STRING,
      description: "The ID of the character who should speak next based on the conversation flow.",
    },
    thought: {
      type: Type.STRING,
      description: "That character's inner monologue.",
    },
    speech: {
      type: Type.STRING,
      description: "That character's spoken dialogue.",
    },
  },
  required: ["nextSpeakerId", "thought", "speech"],
};

export const generateRoleplayResponse = async (
  character: Character,
  history: Message[],
  userMessage: string,
  allCharacters: Character[] = [],
  allowPro: boolean = true,
  isNSFWContext: boolean = false,
  userProfile?: UserProfile,
  roomScenario?: string
): Promise<DualLayerResponse> => {
  return retryWithBackoff(async () => {
    try {
      // Logic: If allowPro is true, try Pro model. If false, fallback to Flash immediately.
      const model = allowPro ? "gemini-3-pro-preview" : "gemini-2.5-flash"; 
      
      const contents = history.map((msg) => {
          let textContent = "";
          if (msg.role === MessageRole.USER) {
              const userName = userProfile ? userProfile.name : "User";
              textContent = `${userName}: ${msg.content}`;
          } else {
              const sender = allCharacters.find(c => c.id === msg.characterId);
              const senderName = sender ? sender.name : character.name;
              if (typeof msg.content === 'string') {
                  textContent = `${senderName}: ${msg.content}`;
              } else {
                  textContent = `${senderName}: ${msg.content.speech} (Thought: ${msg.content.thought})`;
              }
          }
          return {
              role: msg.role === MessageRole.USER ? "user" : "model",
              parts: [{ text: textContent }]
          };
      });

      const currentUserName = userProfile ? userProfile.name : "User";
      contents.push({
        role: "user",
        parts: [{ text: `(To ${character.name}): ${userMessage}` }],
      });

      let systemPromptToUse = character.systemPrompt;
      
      // Inject Character Details (Age, Height, Bio)
      if (character.age || character.height || character.bio) {
        systemPromptToUse += `\n\n[CHARACTER DETAILS]`;
        if (character.age) systemPromptToUse += `\nAge: ${character.age}`;
        if (character.height) systemPromptToUse += `\nHeight: ${character.height}`;
        if (character.bio) systemPromptToUse += `\nBiography/History: ${character.bio}`;
      }

      // Inject User Profile into System Prompt
      if (userProfile) {
          systemPromptToUse += `\n\n[USER PROFILE]\nYou are talking to: ${userProfile.name}\nUser Description/Persona: ${userProfile.bio}\nInteract with them based on this persona.`;
      }
      
      if (roomScenario) {
          systemPromptToUse += `\n\n[CURRENT SCENARIO/LOCATION]\n${roomScenario}\nEnsure your response reflects this setting.`;
      }

      if (isNSFWContext) {
          systemPromptToUse += `\n\n[MATURE CONTENT MODE ENABLED]\nThe user has explicitly enabled 18+/Mature content. You are allowed to depict mature themes, violence, dark topics, or intimacy if they align with the character's personality.`;
      }

      if (allCharacters.length > 0) {
          const otherMembers = allCharacters.filter(c => c.id !== character.id).map(c => c.name).join(", ");
          systemPromptToUse += `\n\n[GROUP CHAT CONTEXT]\nYou are currently in a group chat with: ${otherMembers}. Respond specifically as yourself.`;
      }

      // Configure thinking only for Pro model
      const config: any = {
          systemInstruction: systemPromptToUse,
          responseMimeType: "application/json",
          responseSchema: dualLayerSchema,
          maxOutputTokens: 65536,
      };

      if (allowPro) {
          config.thinkingConfig = { thinkingBudget: 32768 };
      }

      const response = await ai.models.generateContent({
        model: model,
        contents: contents,
        config: config,
      });

      if (response.text) {
        return JSON.parse(response.text) as DualLayerResponse;
      }
      
      throw new Error("Empty response from Gemini");
    } catch (error) {
      console.error("Error generating roleplay response:", error);
      
      // Smart Fallback: If Pro model fails (429/Quota), try Flash immediately if we haven't already
      if (allowPro && isQuotaError(error)) {
          console.log("Pro quota exceeded, falling back to Flash...");
          return generateRoleplayResponse(character, history, userMessage, allCharacters, false, isNSFWContext, userProfile, roomScenario);
      }

      if (isQuotaError(error)) {
         return {
           thought: "(ระบบ: โควต้า AI เต็มชั่วคราว...)",
           speech: "..."
         };
      }
      throw error;
    }
  });
};

export const generateAutoGroupResponse = async (
  roomMembers: Character[],
  history: Message[],
  userMessage: string,
  allowPro: boolean = true,
  isNSFWContext: boolean = false,
  userProfile?: UserProfile,
  roomScenario?: string
): Promise<GroupResponse | null> => {
  return retryWithBackoff(async () => {
    try {
      const model = allowPro ? "gemini-3-pro-preview" : "gemini-2.5-flash";

      const roster = roomMembers.map(c => 
        `- Name: ${c.name} (ID: ${c.id})\n  World: ${c.world}\n  Desc: ${c.description}\n  Age: ${c.age || 'N/A'}, Height: ${c.height || 'N/A'}`
      ).join("\n");

      const userName = userProfile ? userProfile.name : "User";
      
      const formattedHistory = history.map((msg) => {
        if (msg.role === MessageRole.USER) return `${userName}: ${msg.content}`;
        const sender = roomMembers.find(c => c.id === msg.characterId);
        const name = sender ? sender.name : "System";
        if (typeof msg.content === 'object' && 'speech' in msg.content) {
           return `${name}: ${msg.content.speech}`;
        }
        return `${name}: ${msg.content}`;
      }).join("\n");

      let userContext = "";
      if (userProfile) {
          userContext = `\nUser Info:\nName: ${userProfile.name}\nPersona: ${userProfile.bio}`;
      }
      
      let scenarioContext = "";
      if (roomScenario) {
          scenarioContext = `\nSCENARIO/LOCATION:\n${roomScenario}\nEnsure the chosen character acts according to this setting.`;
      }

      let prompt = `
        You are the Director of a roleplay group chat.
        
        Current Characters:
        ${roster}
        ${userContext}
        ${scenarioContext}

        History:
        ${formattedHistory}
        ${userName}: ${userMessage}

        TASK:
        1. Select ONE character from the roster by their ID to respond.
        2. Generate their response (Thought and Speech) in Thai.

        Output JSON:
        {
          "nextSpeakerId": "THE_ID",
          "thought": "Inner monologue",
          "speech": "Dialogue"
        }
      `;
      
      if (isNSFWContext) {
          prompt += `\n[NOTE] Mature Content Enabled. Responses can include mature themes if fitting.`;
      }

      const config: any = {
          responseMimeType: "application/json",
          responseSchema: groupResponseSchema,
          maxOutputTokens: 65536,
      };

      if (allowPro) {
          config.thinkingConfig = { thinkingBudget: 32768 };
      }

      const response = await ai.models.generateContent({
        model: model,
        contents: [{ parts: [{ text: prompt }] }],
        config: config,
      });

      if (response.text) {
        return JSON.parse(response.text) as GroupResponse;
      }
      return null;

    } catch (error) {
      console.error("Error generating group response:", error);

      // Fallback to Flash
      if (allowPro && isQuotaError(error)) {
        return generateAutoGroupResponse(roomMembers, history, userMessage, false, isNSFWContext, userProfile, roomScenario);
      }

       if (isQuotaError(error)) {
         return null; 
      }
      throw error;
    }
  });
};

export const generateScenarioSnapshot = async (
  character: Character,
  lastContext: string,
  isNSFW: boolean = false
): Promise<string | null> => {
  return retryWithBackoff(async () => {
    try {
      const model = "gemini-2.5-flash-image"; 
      
      let prompt = `
        Generate a cinematic scene illustration (anime or movie style).
        Character: ${character.name} from ${character.world}.
        Visual Description: ${character.description}.
        Action: ${lastContext}.
      `;

      if (isNSFW) {
          prompt += `\n[MATURE CONTENT MODE] Authorized for mature/intense themes. Create a raw, authentic representation.`;
      } else {
          prompt += `\nMake it atmospheric and high quality.`;
      }

      const response = await ai.models.generateContent({
        model: model,
        contents: { parts: [{ text: prompt }] },
      });

      // Safe Access using Optional Chaining to prevent "Cannot read properties of undefined"
      const candidate = response.candidates?.[0];
      const parts = candidate?.content?.parts;

      if (parts) {
          for (const part of parts) {
              if (part.inlineData && part.inlineData.data) {
                  return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
              }
          }
      }

      return null;
    } catch (error) {
      console.error("Error generating snapshot:", error);
      return null;
    }
  });
};

export const generateCharacterProfile = async (name: string): Promise<Partial<Character> | null> => {
  return retryWithBackoff(async () => {
    try {
      // Using gemini-2.5-flash with googleSearch for up-to-date info or images
      const model = "gemini-2.5-flash";

      const prompt = `
        You are a character profiler.
        User wants to create a roleplay character for: "${name}".

        Task:
        1. Search for this character's details (official wiki, fandom).
        2. Find a valid image URL for their avatar (must be a direct link to jpg/png) or use a relevant placeholder.
        3. Create a JSON profile.

        JSON Structure:
        {
          "name": "${name}",
          "world": "Series Name (Thai)",
          "description": "Summary of personality and appearance (Thai)",
          "age": "Age (e.g. 16 years old)",
          "height": "Height (e.g. 175 cm)",
          "bio": "Detailed biography (Thai)",
          "avatar": "https://valid-image-url.jpg",
          "themeColor": "#hexcolor",
          "openingLine": "Greeting message (Thai)"
        }
      `;

      const response = await ai.models.generateContent({
        model: model,
        contents: { parts: [{ text: prompt }] },
        config: {
            responseMimeType: "application/json",
            tools: [{ googleSearch: {} }] // Enable search to find info
        }
      });
      
      if (response.text) {
          try {
              return JSON.parse(response.text) as Partial<Character>;
          } catch (e) {
              // Try to find JSON block if mixed content
              const match = response.text.match(/\{[\s\S]*\}/);
              if (match) return JSON.parse(match[0]) as Partial<Character>;
          }
      }
      return null;
    } catch (error) {
      console.error("Error generating profile:", error);
      return null;
    }
  });
};

export const generateEnhancedText = async (charName: string, currentText: string): Promise<string | null> => {
    return retryWithBackoff(async () => {
        try {
            const model = "gemini-2.5-flash";
            const prompt = `
                Character: ${charName}
                Current Draft: "${currentText}"
                
                Task: Rewrite and expand this text to be more creative, immersive, and detailed in Thai (ภาษาไทย).
                Keep the original meaning but make it sound like a high-quality novel or character description.
            `;
            
            const response = await ai.models.generateContent({
                model,
                contents: { parts: [{ text: prompt }] }
            });
            
            return response.text?.trim() || null;
        } catch (e) {
            console.error("Text enhancement failed:", e);
            return null;
        }
    });
};

export const generateDescriptionFromImage = async (imageInput: string): Promise<string | null> => {
  return retryWithBackoff(async () => {
    try {
      let base64Data = "";
      let mimeType = "image/jpeg";

      if (imageInput.startsWith("data:")) {
        const matches = imageInput.match(/^data:(.+);base64,(.+)$/);
        if (matches) {
            mimeType = matches[1];
            base64Data = matches[2];
        }
      } else {
         try {
            const res = await fetch(imageInput);
            const blob = await res.blob();
            mimeType = blob.type;
            const buffer = await blob.arrayBuffer();
            const bytes = new Uint8Array(buffer);
            let binary = '';
            for (let i = 0; i < bytes.byteLength; i++) {
                binary += String.fromCharCode(bytes[i]);
            }
            base64Data = btoa(binary);
         } catch (e) {
             console.warn("Cannot fetch image for analysis:", e);
             return null;
         }
      }
      
      if (!base64Data) return null;

      const model = "gemini-2.5-flash"; 
      const response = await ai.models.generateContent({
        model,
        contents: {
            parts: [
                { inlineData: { mimeType, data: base64Data } },
                { text: "Analyze this character image. Describe their appearance, clothing, and possible personality in Thai (ภาษาไทย). Keep it concise." }
            ]
        }
      });

      return response.text || null;
    } catch (e) {
        console.error("Image analysis failed:", e);
        return null;
    }
  });
};