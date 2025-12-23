import { GoogleGenerativeAI } from "@google/generative-ai";

let genAI = null;
let model = null;

export async function sendMessageToGemini(apiKey, history, message, imageFile = null) {
    if (!genAI) {
        genAI = new GoogleGenerativeAI(apiKey);
        model = genAI.getGenerativeModel({ model: "gemini-pro" }); // Starts with text model
    }

    // If there's an image, switch to gemini-pro-vision (or gemini-1.5-flash which supports both)
    // Note: 'gemini-pro' (1.0) is text-only. 'gemini-1.5-flash' is multimodal and faster.
    // We'll use 1.5-flash by default for a modern experience if the key allows, 
    // otherwise fallback logic might be needed, but sticking to 1.5-flash is safest for "Nexia" features.

    const currentModelName = imageFile ? "gemini-1.5-flash" : "gemini-1.5-flash";
    model = genAI.getGenerativeModel({ model: currentModelName });

    const chat = model.startChat({
        history: history,
        generationConfig: {
            maxOutputTokens: 8000, // Large context
        },
    });

    let msgPart = [message];

    if (imageFile) {
        const imageData = await fileToGenerativePart(imageFile);
        msgPart = [message || "Describe this image", imageData]; // API expects text + image in array for multimodal

        // Note: startChat with history + new image is tricky in older SDKs, 
        // but 1.5 support is robust. However, for true multiturn with images, 
        // it's often safer to use `model.generateContentStream` for the single turn if it's just one image.
        // BUT we want to keep history.
        // Let's try sending it as a chat message part.
    }

    const result = await chat.sendMessageStream(msgPart);
    return result.stream;
}

async function fileToGenerativePart(file) {
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => {
            const base64Data = reader.result.split(',')[1];
            resolve({
                inlineData: {
                    data: base64Data,
                    mimeType: file.type
                }
            });
        };
        reader.readAsDataURL(file);
    });
}
