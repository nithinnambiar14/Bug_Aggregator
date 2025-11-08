// frontend/src/components/CityAutocomplete.jsx
import { useState, useEffect, useRef } from 'react';
import { MapPin, X, Loader2 } from 'lucide-react';

export default function CityAutocomplete({ 
  value, 
  onChange, 
  placeholder, 
  label,
  name 
}) {
  const [inputValue, setInputValue] = useState(value);
  const [suggestions, setSuggestions] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [loading, setLoading] = useState(false);
  const wrapperRef = useRef(null);
  const debounceTimer = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Update input value when prop changes
  useEffect(() => {
    setInputValue(value);
  }, [value]);

  // Cleanup debounce timer
  useEffect(() => {
    return () => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }
    };
  }, []);

  // Fetch cities from API
  const fetchCities = async (query) => {
    if (query.length < 2) {
      setSuggestions([]);
      setIsOpen(false);
      return;
    }

    setLoading(true);
    
    try {
      const response = await fetch(
        `http://localhost:5000/api/cities?q=${encodeURIComponent(query)}`
      );
      
      if (!response.ok) {
        throw new Error('Failed to fetch cities');
      }
      
      const data = await response.json();
      setSuggestions(data.cities || []);
      setIsOpen(data.cities && data.cities.length > 0);
      setHighlightedIndex(-1);
    } catch (error) {
      console.error('Error fetching cities:', error);
      setSuggestions([]);
      setIsOpen(false);
    } finally {
      setLoading(false);
    }
  };

  // Fetch popular cities (used when focusing with empty input)
  const fetchPopularCities = async () => {
    setLoading(true);
    try {
      const response = await fetch('http://localhost:5000/api/cities/popular');
      if (!response.ok) {
        throw new Error('Failed to fetch popular cities');
      }
      const data = await response.json();
      setSuggestions(data.cities || []);
      setIsOpen(Boolean(data.cities && data.cities.length));
      setHighlightedIndex(-1);
    } catch (error) {
      console.error('Error fetching popular cities:', error);
      setSuggestions([]);
      setIsOpen(false);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const newValue = e.target.value;
    setInputValue(newValue);
    
    // Clear previous timer
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }
    
    // Debounce API call
    if (newValue.length >= 2) {
      debounceTimer.current = setTimeout(() => {
        fetchCities(newValue);
      }, 300);
    } else {
      setSuggestions([]);
      setIsOpen(false);
    }
    
    onChange({ target: { name, value: newValue } });
  };

  const handleSelect = (city) => {
    setInputValue(city.name);
    onChange({ target: { name, value: city.name } });
    setSuggestions([]);
    setIsOpen(false);
  };

  const handleClear = () => {
    setInputValue('');
    onChange({ target: { name, value: '' } });
    setSuggestions([]);
    setIsOpen(false);
  };

  const handleKeyDown = (e) => {
    if (!isOpen) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setHighlightedIndex((prev) => 
          prev < suggestions.length - 1 ? prev + 1 : prev
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : -1));
        break;
      case 'Enter':
        e.preventDefault();
        if (highlightedIndex >= 0 && highlightedIndex < suggestions.length) {
          handleSelect(suggestions[highlightedIndex]);
        }
        break;
      case 'Escape':
        setIsOpen(false);
        break;
      default:
        break;
    }
  };

  return (
    <div ref={wrapperRef} className="relative">
      <label className="block text-sm font-medium text-gray-700 mb-2">
        <MapPin className="w-4 h-4 inline mr-1" />
        {label}
      </label>
      
      <div className="relative">
        <input
          type="text"
          name={name}
          value={inputValue}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onFocus={() => {
            if (inputValue.length >= 2 && suggestions.length > 0) {
              setIsOpen(true);
            } else if (!inputValue) {
              fetchPopularCities();
            }
          }}
          placeholder={placeholder}
          className="w-full px-4 py-3 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition"
          autoComplete="off"
        />
        
        <div className="absolute right-3 top-1/2 -translate-y-1/2">
          {loading ? (
            <Loader2 className="w-4 h-4 text-gray-400 animate-spin" />
          ) : inputValue ? (
            <button
              type="button"
              onClick={handleClear}
              className="text-gray-400 hover:text-gray-600 transition"
            >
              <X className="w-4 h-4" />
            </button>
          ) : null}
        </div>
      </div>

      {/* Suggestions Dropdown */}
      {isOpen && suggestions.length > 0 && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-y-auto">
          {suggestions.map((city, index) => (
            <button
              key={city._id || `${city.name}-${city.state}`}
              type="button"
              onClick={() => handleSelect(city)}
              onMouseEnter={() => setHighlightedIndex(index)}
              className={`w-full text-left px-4 py-3 hover:bg-indigo-50 transition cursor-pointer border-b border-gray-100 last:border-b-0 ${
                index === highlightedIndex ? 'bg-indigo-50' : ''
              }`}
            >
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-indigo-600 flex-shrink-0" />
                <div>
                  <div className="font-medium text-gray-800">{city.name}</div>
                  <div className="text-xs text-gray-500">{city.state}</div>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Hint text */}
      {inputValue.length > 0 && inputValue.length < 2 && !loading && (
        <p className="text-xs text-gray-500 mt-1">
          Type at least 2 characters to see suggestions
        </p>
      )}

      {/* No results */}
      {isOpen && suggestions.length === 0 && inputValue.length >= 2 && !loading && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg p-4">
          <p className="text-sm text-gray-500 text-center">No cities found</p>
        </div>
      )}
    </div>
  );
}