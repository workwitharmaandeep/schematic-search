// app/page.js
"use client";

import { useState } from 'react';

export default function Home() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query) return;

    setIsLoading(true);
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
      const data = await res.json();
      setResults(data);
    } catch (error) {
      console.error("Search failed:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    // Adjusted padding for mobile (p-4) and desktop (md:p-8)
    <main className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-5xl mx-auto">
        
        {/* Header - scaled text for different screen sizes */}
        <h1 className="text-3xl md:text-5xl font-bold text-center text-gray-800 mb-6 md:mb-10">
          Schematic Finder
        </h1>

        {/* Search Form - Stacks vertically on phones, sits side-by-side on tablets+ */}
        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3 md:gap-4 mb-8 md:mb-12">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search for amplifiers, radios, etc..."
            className="flex-1 px-4 py-3 md:px-6 md:py-4 text-base md:text-lg border border-gray-300 rounded-xl shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all w-full"
          />
          <button
            type="submit"
            disabled={isLoading}
            className="w-full sm:w-auto px-6 py-3 md:px-8 md:py-4 bg-blue-600 text-white text-base md:text-lg font-semibold rounded-xl hover:bg-blue-700 disabled:bg-blue-300 transition-colors shadow-sm whitespace-nowrap"
          >
            {isLoading ? 'Searching...' : 'Search'}
          </button>
        </form>

        {/* Results Grid - 1 column mobile, 2 columns tablet, 3 columns desktop */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
          {results.map((item) => (
            <a 
              key={item.id} 
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-col p-5 md:p-6 bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md hover:border-blue-300 transition-all group"
            >
              <div className="text-[10px] md:text-xs font-bold tracking-wider text-blue-600 uppercase mb-2 break-words">
                {item.category.replace(/\//g, ' • ')}
              </div>
              <div className="text-gray-800 font-medium group-hover:text-blue-600 line-clamp-2">
                {item.title}
              </div>
            </a>
          ))}
          
          {results.length === 0 && !isLoading && query && (
            <div className="col-span-full text-center text-gray-500 py-12 px-4">
              No schematics found for "{query}". Try a broader term.
            </div>
          )}
        </div>

      </div>
    </main>
  );
}