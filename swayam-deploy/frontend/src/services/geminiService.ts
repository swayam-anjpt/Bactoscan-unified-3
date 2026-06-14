import { AnalysisResponse } from "../types";

// Calls the backend /api/analyze endpoint — the backend uses the server-side
// GEMINI_API_KEY, so this works even without the key being present in the browser.
export async function analyzeBacterialImage(
  base64Image: string,
  userId?: string,
  customModelId?: string
): Promise<AnalysisResponse> {
  try {
    // Extract base64 data and mime type from the data URL
    const mimeMatch = base64Image.match(/^data:([^;]+);base64,/);
    const mimeType = mimeMatch ? mimeMatch[1] : "image/jpeg";
    const imageData = base64Image.split(',')[1] || base64Image;

    const response = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageData, mimeType, customModelId })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `Server error: ${response.status}`);
    }

    const analysisResult: AnalysisResponse = await response.json();

    if (analysisResult.status === 'error' && !analysisResult.message) {
      analysisResult.message = "TRY A RELEVANT IMAGE";
    }

    return analysisResult;
  } catch (error) {
    console.error("Analysis Error:", error);
    return {
      status: "error",
      message: error instanceof Error ? error.message : "Analysis failed. Please try again."
    };
  }
}
