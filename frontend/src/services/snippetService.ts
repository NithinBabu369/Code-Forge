
const API_BASE_URL = "http://127.0.0.1:8000/api/v1";

export interface Snippet {
  id: string;
  slug: string;
  language: string;
  title: string;
  files: Record<string, string>;
  stdin: string;
  created_at: string;
  updated_at: string;
}

export interface CreateSnippetRequest {
  language: string;
  title: string;
  files: Record<string, string>;
  stdin: string;
}

export async function saveSnippet(
  data: CreateSnippetRequest
): Promise<Snippet> {
  const response = await fetch(`${API_BASE_URL}/snippets`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Failed to save snippet.");
  }

  return response.json();
}

export async function loadSnippet(
  slug: string
): Promise<Snippet> {
  const response = await fetch(
    `${API_BASE_URL}/snippets/${encodeURIComponent(slug)}`
  );

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Failed to load snippet.");
  }

  return response.json();
}
