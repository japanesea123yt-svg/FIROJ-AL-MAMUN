import { GoogleGenAI, Modality } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function generateSpeech(text: string, voiceName: string, pitch?: string) {
  const trimmedText = text.trim();
  if (!trimmedText) throw new Error("Text field khali thakte parbe na.");
  if (trimmedText.length > 5000) throw new Error("Ato boro text ekbare generate kora jabe na. Doya kore 5000 characters er moddhe likhun.");
  
  try {
    // Instruction for pitch/style if specified
    const finalPrompt = pitch && pitch !== 'normal' 
      ? `[System: Speaking style: ${pitch}] ${trimmedText}`
      : trimmedText;

    console.log("Calling Gemini TTS with:", { voiceName, pitch, textLength: trimmedText.length });

    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-tts-preview",
      contents: [{ parts: [{ text: finalPrompt }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: voiceName.split(' ')[0] },
          },
        },
      },
    });

    const candidate = response.candidates?.[0];
    if (!candidate) {
      throw new Error("AI kono response dai ni. Abar chesta korun.");
    }

    const audioPart = candidate.content?.parts?.find(
      (part: any) => part.inlineData?.data
    );
    
    const base64Audio = audioPart?.inlineData?.data;

    if (!base64Audio) {
      console.error("Gemini Response No Audio. Candidate:", candidate);
      throw new Error("Audio data pawa jachhe na. Possible token limit issue ba connection error.");
    }

    return base64Audio;
  } catch (error: any) {
    console.error("TTS Generation Error:", error);
    
    if (error?.message?.includes('429')) {
      throw new Error("Quota sesh hoyeche ba khub druto request pathano hochhe. Doya kore 1 minute por chesta korun.");
    }
    
    if (error?.message?.includes('token') || error?.message?.includes('limit')) {
      throw new Error("Text-ti khub boro hoye geche. Doya kore chhoto kore abar chesta korun.");
    }

    if (error?.message?.includes('API key')) {
      throw new Error("API Key thik thak set kora nei. Doya kore AI Studio-r Secrets check korun.");
    }
    
    throw new Error(error.message || "Voice generate korte somossa hoyeche. Abar chesta korun.");
  }
}
