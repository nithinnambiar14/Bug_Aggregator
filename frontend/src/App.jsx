import { useState } from 'react';
import { Search, Bus, MapPin, Calendar, IndianRupee, Clock, Users } from 'lucide-react';
import CityAutocomplete from './components/CityAutocomplete';

export default function App() {
  const [searchParams, setSearchParams] = useState({
    source: '',
    destination: '',
    date: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  });
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSearch = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    
    try {
      // 1) Trigger scraping on the backend for the given params
      const scrapeResponse = await fetch('http://localhost:5000/api/scrape', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(searchParams)
      });

      if (!scrapeResponse.ok) {
        const errText = await scrapeResponse.text();
        throw new Error(errText || 'Failed to start scraping');
      }

      // 2) After scraping completes, fetch the aggregated results
      const query = new URLSearchParams(searchParams).toString();
      const response = await fetch(`http://localhost:5000/api/search?${query}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch results');
      }
      
      const data = await response.json();
      setResults(data.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    setSearchParams({
      ...searchParams,
      [e.target.name]: e.target.value
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="bg-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center gap-3">
            <Bus className="w-8 h-8 text-indigo-600" />
            <h1 className="text-2xl font-bold text-gray-800">BusCompare</h1>
            <span className="text-sm text-gray-500 ml-2">Find the cheapest bus tickets</span>
          </div>
        </div>
      </header>

      {/* Search Form */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="bg-white rounded-2xl shadow-xl p-8 mb-8">
          <form onSubmit={handleSearch} className="space-y-6">
            <div className="grid md:grid-cols-3 gap-6">
              {/* Source */}
              <CityAutocomplete
                name="source"
                value={searchParams.source}
                onChange={handleInputChange}
                placeholder="e.g., Bangalore"
                label="From"
              />

              {/* Destination */}
              <CityAutocomplete
                name="destination"
                value={searchParams.destination}
                onChange={handleInputChange}
                placeholder="e.g., Mumbai"
                label="To"
              />

              {/* Date */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <Calendar className="w-4 h-4 inline mr-1" />
                  Journey Date
                </label>
                <input
                  type="date"
                  name="date"
                  value={searchParams.date}
                  onChange={handleInputChange}
                  min={new Date().toISOString().split('T')[0]}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-indigo-600 text-white py-4 rounded-lg font-semibold hover:bg-indigo-700 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Searching...
                </>
              ) : (
                <>
                  <Search className="w-5 h-5" />
                  Search Buses
                </>
              )}
            </button>
          </form>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-6 py-4 rounded-lg mb-6">
            <p className="font-medium">Error: {error}</p>
          </div>
        )}

        {/* Results */}
        {results && (
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-bold text-gray-800 mb-4">
                Search Results
              </h2>
              <div className="grid md:grid-cols-3 gap-4 text-sm">
                <div>
                  <span className="text-gray-600">Total Buses:</span>
                  <span className="font-semibold ml-2">{results.total}</span>
                </div>
                <div>
                  <span className="text-gray-600">Source:</span>
                  <span className="font-semibold ml-2">{results.searchParams?.source}</span>
                </div>
                <div>
                  <span className="text-gray-600">Destination:</span>
                  <span className="font-semibold ml-2">{results.searchParams?.destination}</span>
                </div>
              </div>
            </div>

            {/* Bus Cards */}
            <div className="space-y-4">
              {results.buses && results.buses.length > 0 ? (
                results.buses.map((bus, index) => (
                  <div key={index} className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition">
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                      {/* Bus Info */}
                      <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-800 mb-1">
                          {bus.busName}
                        </h3>
                        <p className="text-sm text-gray-600">{bus.operatorName}</p>
                        <div className="flex gap-2 mt-2">
                          <span className="px-2 py-1 bg-indigo-100 text-indigo-700 text-xs rounded">
                            {bus.busType}
                          </span>
                          <span className="px-2 py-1 bg-green-100 text-green-700 text-xs rounded">
                            {bus.platform}
                          </span>
                        </div>
                      </div>

                      {/* Timing */}
                      <div className="flex items-center gap-4">
                        <div className="text-center">
                          <div className="text-lg font-bold text-gray-800">
                            {bus.departureTime}
                          </div>
                          <div className="text-xs text-gray-500">Departure</div>
                        </div>
                        <div className="flex items-center gap-2 text-gray-400">
                          <Clock className="w-4 h-4" />
                          <span className="text-sm">{bus.duration}</span>
                        </div>
                        <div className="text-center">
                          <div className="text-lg font-bold text-gray-800">
                            {bus.arrivalTime}
                          </div>
                          <div className="text-xs text-gray-500">Arrival</div>
                        </div>
                      </div>

                      {/* Price & Seats */}
                      <div className="text-right">
                        <div className="flex items-center justify-end gap-1 text-2xl font-bold text-indigo-600 mb-1">
                          <IndianRupee className="w-5 h-5" />
                          {bus.discountedPrice || bus.basePrice}
                        </div>
                        {bus.discountedPrice && (
                          <div className="text-sm text-gray-400 line-through">
                            ₹{bus.basePrice}
                          </div>
                        )}
                        <div className="flex items-center justify-end gap-1 text-sm text-gray-600 mt-2">
                          <Users className="w-4 h-4" />
                          {bus.availableSeats} seats
                        </div>
                      </div>
                    </div>

                    {/* Coupons */}
                    {bus.applicableCoupons && bus.applicableCoupons.length > 0 && (
                      <div className="mt-4 pt-4 border-t">
                        <p className="text-sm font-medium text-gray-700 mb-2">Available Coupons:</p>
                        <div className="flex gap-2 flex-wrap">
                          {bus.applicableCoupons.map((coupon, i) => (
                            <span key={i} className="px-3 py-1 bg-yellow-100 text-yellow-800 text-xs rounded-full">
                              {coupon.code} - ₹{coupon.discount} off
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div className="bg-white rounded-lg shadow-md p-12 text-center">
                  <Bus className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-gray-800 mb-2">No buses found</h3>
                  <p className="text-gray-600">Try searching for a different route or date</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Empty State */}
        {!results && !loading && !error && (
          <div className="bg-white rounded-lg shadow-md p-12 text-center">
            <Search className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-800 mb-2">
              Start your search
            </h3>
            <p className="text-gray-600">
              Enter your travel details above to find the best bus tickets
            </p>
          </div>
        )}
      </main>
    </div>
  );
}