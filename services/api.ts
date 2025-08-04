import { API_BASE_URL } from '../constants';
import type { CustomTTSRequest, UpdateStatusResponse, AppSettings, PartialAppSettings, PredefinedVoice } from '../types';

async function handleResponse<T,>(response: Response): Promise<T> {
  if (!response.ok) {
    let errorDetail = 'An unexpected error occurred.';
    try {
      const errorData = await response.json();
      errorDetail = errorData.detail || `HTTP error! status: ${response.status}`;
    } catch (e) {
      errorDetail = `HTTP error! status: ${response.status}`;
    }
    throw new Error(errorDetail);
  }
  return response.json() as Promise<T>;
}

export async function getInitialData(): Promise<AppSettings> {
  const response = await fetch(`${API_BASE_URL}/api/ui/initial-data`);
  return handleResponse<AppSettings>(response);
}

export async function saveSettings(settings: PartialAppSettings): Promise<UpdateStatusResponse> {
  // DEVELOPER NOTE: The requestBody for /save_settings is missing from the OpenAPI spec.
  // This implementation assumes it accepts a partial JSON object of the settings.
  const response = await fetch(`${API_BASE_URL}/save_settings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(settings),
  });
  return handleResponse<UpdateStatusResponse>(response);
}

export async function resetSettings(): Promise<UpdateStatusResponse> {
  const response = await fetch(`${API_BASE_URL}/reset_settings`, { method: 'POST' });
  return handleResponse<UpdateStatusResponse>(response);
}

export async function restartServer(): Promise<UpdateStatusResponse> {
  const response = await fetch(`${API_BASE_URL}/restart_server`, { method: 'POST' });
  return handleResponse<UpdateStatusResponse>(response);
}

export async function getReferenceFiles(): Promise<string[]> {
  const response = await fetch(`${API_BASE_URL}/get_reference_files`);
  return handleResponse<string[]>(response);
}

export async function getPredefinedVoices(): Promise<PredefinedVoice[]> {
  const response = await fetch(`${API_BASE_URL}/get_predefined_voices`);
  const data = await handleResponse<any[]>(response);
  // The comment about the API format `[{ "Alice (ENG)": "alice.wav" }]` may be outdated.
  // The new implementation robustly handles both a structured format and the old format.
  return data.map(voiceObj => {
    // Handle structured format like { name: '..', filename: '..' }
    // It is possible the API uses 'display_name' as a key for the voice name.
    const name = voiceObj.name || voiceObj.display_name;
    const filename = voiceObj.filename;

    if (name && filename) {
      return { name, filename };
    }

    // Fallback to the originally assumed format where the key is the name.
    const key = Object.keys(voiceObj)[0];
    const value = voiceObj[key];
    return { name: key, filename: value };
  });
}

export async function uploadFiles(files: File[], endpoint: '/upload_reference' | '/upload_predefined_voice'): Promise<any> {
  const formData = new FormData();
  files.forEach(file => formData.append('files', file));

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method: 'POST',
    body: formData,
  });
  return handleResponse<any>(response);
}

export async function generateTts(request: CustomTTSRequest): Promise<Blob> {
    const response = await fetch(`${API_BASE_URL}/tts`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Accept': `audio/${request.output_format || 'wav'}`,
        },
        body: JSON.stringify(request),
    });

    if (!response.ok) {
        let errorDetail = 'Failed to generate audio.';
        try {
            const errorData = await response.json();
            errorDetail = errorData.detail || `HTTP error! status: ${response.status}`;
        } catch (e) {
            errorDetail = `HTTP error! status: ${response.status}`;
        }
        throw new Error(errorDetail);
    }
    
    return response.blob();
}