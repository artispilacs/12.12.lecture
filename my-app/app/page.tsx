
"use client";

import { useState, type FormEvent } from "react";

type GitHubUser = {
  login: string;
  name: string | null;
  avatar_url: string;
  bio: string | null;
  location: string | null;
  public_repos: number;
  followers: number;
  following: number;
  html_url: string;
};

export default function Home() {
  const [username, setUsername] = useState("");
  const [user, setUser] = useState<GitHubUser | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [stored, setStored] = useState<{ requestId: number; statusCode: number | null; responseTimeMs: number; data: unknown } | null>(null);

  async function searchUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!username.trim() || loading) return;

    setLoading(true);
    setError("");
    setUser(null);
    setStored(null);

    try {
      const response = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim() }),
      });
      const result = await response.json();

      if (result.requestId != null) {
        setStored(result);
      }

      if (!response.ok) {
        throw new Error(result.error || `API error: ${response.status}`);
      }

      setUser(result.data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white p-6">
      <div className="max-w-2xl mx-auto pt-16">

        <h1 className="text-4xl font-bold text-center mb-3">
          GitHub User Finder
        </h1>

        <p className="text-slate-400 text-center mb-8">
          Search for GitHub users using REST API
        </p>

        <form onSubmit={searchUser} className="flex gap-3 mb-8">
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Enter GitHub username"
            aria-label="GitHub username"
            required
            maxLength={39}
            className="flex-1 min-w-0 bg-slate-800 border border-slate-700 rounded-lg p-3"
          />

          <button
            type="submit"
            disabled={loading}
            className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 px-6 py-3 rounded-lg"
          >
            {loading ? "Loading..." : "Search"}
          </button>
        </form>

        {error && (
          <p role="alert" className="bg-red-900 p-4 rounded-lg mb-6">
            {error}
          </p>
        )}

        {user && (
          <div className="bg-slate-800 rounded-2xl p-8 shadow-xl">

            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={user.avatar_url}
              alt={user.login}
              className="w-32 h-32 rounded-full mx-auto mb-4"
            />

            <h2 className="text-2xl font-bold text-center">
              {user.name || user.login}
            </h2>

            <p className="text-blue-400 text-center mb-4">
              @{user.login}
            </p>

            <p className="text-center text-slate-300 mb-3">
              {user.bio || "No biography available"}
            </p>

            <p className="text-center text-slate-400 mb-6">
              {user.location || "Location not specified"}
            </p>

            <div className="grid grid-cols-3 gap-3 text-center mb-6">
              <div className="bg-slate-700 rounded-lg p-3">
                <p className="text-2xl font-bold">{user.public_repos}</p>
                <p className="text-xs">Repositories</p>
              </div>

              <div className="bg-slate-700 rounded-lg p-3">
                <p className="text-2xl font-bold">{user.followers}</p>
                <p className="text-xs">Followers</p>
              </div>

              <div className="bg-slate-700 rounded-lg p-3">
                <p className="text-2xl font-bold">{user.following}</p>
                <p className="text-xs">Following</p>
              </div>
            </div>

            <a
              href={user.html_url}
              target="_blank"
              rel="noopener noreferrer"
              className="block text-center bg-blue-600 hover:bg-blue-700 p-3 rounded-lg"
            >
              View GitHub Profile
            </a>

            <p className="text-green-400 text-center mt-4">
              API request successful
            </p>
          </div>
        )}

        {stored && (
          <section aria-live="polite" className="mt-6 bg-slate-800 rounded-xl p-5">
            <h2 className="text-xl font-semibold text-green-400">Request and output saved to database</h2>
            <p className="text-slate-300 mt-2 text-sm">
              Record ID: {stored.requestId} | GitHub status: {stored.statusCode ?? "Network error"} | {stored.responseTimeMs} ms
            </p>
            <details className="mt-4">
              <summary className="cursor-pointer text-blue-400">View stored JSON output</summary>
              <pre className="mt-3 p-3 bg-slate-950 rounded-lg text-xs overflow-auto max-h-80">{JSON.stringify(stored.data, null, 2)}</pre>
            </details>
          </section>
        )}

        <footer className="text-center text-slate-500 mt-10 text-sm">
          TSI | Lecture 11 – API | Artis Pilacs
        </footer>

      </div>
    </main>
  );
}
