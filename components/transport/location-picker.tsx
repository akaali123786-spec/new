"use client";

import React, { useState, useCallback, useRef, useEffect } from "react";
import { MapPin, Search, X, Loader2, School, Navigation } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

interface Location {
  latitude: number;
  longitude: number;
  address: string;
  name?: string; // Place name (e.g., "BMR towers")
  placeId?: string;
}

interface LocationPickerProps {
  value?: Location;
  onChange: (location: Location | undefined) => void;
  placeholder?: string;
  label?: string;
  isSchoolStop?: boolean;
  onSchoolStopChange?: (isSchool: boolean) => void;
  disabled?: boolean;
  className?: string;
}

interface PlacePrediction {
  place_id: string;
  description: string;
  structured_formatting: {
    main_text: string;
    secondary_text: string;
  };
}

// Google Maps API loader
let googleMapsPromise: Promise<typeof google> | null = null;

function loadGoogleMapsApi(): Promise<typeof google> {
  if (googleMapsPromise) {
    return googleMapsPromise;
  }

  if (typeof window !== "undefined" && window.google?.maps) {
    return Promise.resolve(window.google);
  }

  googleMapsPromise = new Promise((resolve, reject) => {
    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
    if (!apiKey) {
      reject(new Error("Google Maps API key not configured. Please add NEXT_PUBLIC_GOOGLE_MAPS_API_KEY to your .env.local file."));
      return;
    }

    // Check if script already exists
    const existingScript = document.querySelector(`script[src*="maps.googleapis.com"]`);
    if (existingScript) {
      if (window.google?.maps) {
        resolve(window.google);
        return;
      }
      // Wait a bit for the existing script to load
      const checkInterval = setInterval(() => {
        if (window.google?.maps) {
          clearInterval(checkInterval);
          resolve(window.google);
        }
      }, 100);
      setTimeout(() => {
        clearInterval(checkInterval);
        if (!window.google?.maps) {
          reject(new Error("Google Maps API failed to load"));
        }
      }, 5000);
      return;
    }

    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places&loading=async`;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      if (window.google?.maps) {
        resolve(window.google);
      } else {
        reject(new Error("Google Maps API loaded but not available"));
      }
    };
    script.onerror = () => reject(new Error("Failed to load Google Maps API. Please check your API key and ensure the required APIs are enabled."));
    document.head.appendChild(script);
  });

  return googleMapsPromise;
}

export function LocationPicker({
  value,
  onChange,
  placeholder = "Search for a location...",
  label,
  isSchoolStop = false,
  onSchoolStopChange,
  disabled = false,
  className = "",
}: LocationPickerProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [predictions, setPredictions] = useState<PlacePrediction[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [isMapLoaded, setIsMapLoaded] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const markerRef = useRef<google.maps.Marker | null>(null);
  const autocompleteServiceRef = useRef<google.maps.places.AutocompleteService | null>(null);
  const placesServiceRef = useRef<google.maps.places.PlacesService | null>(null);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Load Google Maps API
  useEffect(() => {
    loadGoogleMapsApi()
      .then(() => {
        setIsMapLoaded(true);
        setError(null);
        // Initialize PlacesService with a dummy div (required by API)
        if (window.google?.maps?.places && !placesServiceRef.current) {
          const dummyDiv = document.createElement("div");
          placesServiceRef.current = new google.maps.places.PlacesService(dummyDiv);
        }
      })
      .catch((err) => {
        console.error("Failed to load Google Maps:", err);
        setError("Google Maps not available. Please enter coordinates manually.");
      });
  }, []);

  // Initialize map when shown
  useEffect(() => {
    if (!showMap || !isMapLoaded || !mapContainerRef.current || mapRef.current) {
      return;
    }

    const defaultCenter = value
      ? { lat: value.latitude, lng: value.longitude }
      : { lat: 17.3850, lng: 78.4867 }; // Default to Hyderabad

    const map = new google.maps.Map(mapContainerRef.current, {
      center: defaultCenter,
      zoom: 15,
      mapTypeControl: false,
      fullscreenControl: false,
      streetViewControl: false,
    });

    mapRef.current = map;
    placesServiceRef.current = new google.maps.places.PlacesService(map);

    // Create draggable marker
    const marker = new google.maps.Marker({
      position: defaultCenter,
      map: map,
      draggable: true,
      animation: google.maps.Animation.DROP,
    });

    markerRef.current = marker;

    // Handle marker drag
    marker.addListener("dragend", () => {
      const position = marker.getPosition();
      if (position) {
        reverseGeocode(position.lat(), position.lng());
      }
    });

    // Handle map click
    map.addListener("click", (e: google.maps.MapMouseEvent) => {
      if (e.latLng) {
        marker.setPosition(e.latLng);
        reverseGeocode(e.latLng.lat(), e.latLng.lng());
      }
    });

    return () => {
      marker.setMap(null);
    };
  }, [showMap, isMapLoaded, value]);

  // Update marker position when value changes
  useEffect(() => {
    if (markerRef.current && value) {
      const position = new google.maps.LatLng(value.latitude, value.longitude);
      markerRef.current.setPosition(position);
      mapRef.current?.panTo(position);
    }
  }, [value]);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Reverse geocode to get address from coordinates
  const reverseGeocode = async (lat: number, lng: number) => {
    if (!isMapLoaded) return;

    try {
      const geocoder = new google.maps.Geocoder();
      const result = await geocoder.geocode({ location: { lat, lng } });

      if (result.results[0]) {
        onChange({
          latitude: lat,
          longitude: lng,
          address: result.results[0].formatted_address,
          placeId: result.results[0].place_id,
        });
      } else {
        onChange({
          latitude: lat,
          longitude: lng,
          address: `${lat.toFixed(6)}, ${lng.toFixed(6)}`,
        });
      }
    } catch (error) {
      console.error("Reverse geocoding failed:", error);
      onChange({
        latitude: lat,
        longitude: lng,
        address: `${lat.toFixed(6)}, ${lng.toFixed(6)}`,
      });
    }
  };

  // Search for places
  const searchPlaces = useCallback(
    async (query: string) => {
      if (!query.trim() || !isMapLoaded) {
        setPredictions([]);
        setShowDropdown(false);
        return;
      }

      setIsLoading(true);
      setError(null); // Clear any previous errors

      try {
        if (!window.google?.maps?.places) {
          throw new Error("Places API not loaded. Please ensure Places API is enabled in Google Cloud Console.");
        }

        if (!autocompleteServiceRef.current) {
          autocompleteServiceRef.current = new google.maps.places.AutocompleteService();
        }

        autocompleteServiceRef.current.getPlacePredictions(
          {
            input: query,
            componentRestrictions: { country: "in" }, // Restrict to India
          },
          (result, status) => {
            setIsLoading(false);
            
            if (status === google.maps.places.PlacesServiceStatus.OK) {
              // The result is directly an array of predictions
              const predictions = Array.isArray(result) ? result : [];
              setPredictions(predictions);
              setShowDropdown(true);
              setError(null);
            } else if (status === google.maps.places.PlacesServiceStatus.REQUEST_DENIED) {
              setError("Places API access denied. Please check your API key.");
              setPredictions([]);
              setShowDropdown(false);
            } else if (status === google.maps.places.PlacesServiceStatus.ZERO_RESULTS) {
              setPredictions([]);
              setShowDropdown(true);
              setError(null);
            } else if (status === google.maps.places.PlacesServiceStatus.OVER_QUERY_LIMIT) {
              setError("API quota exceeded. Please try again later.");
              setPredictions([]);
              setShowDropdown(false);
            } else {
              setPredictions([]);
              setShowDropdown(false);
            }
          }
        );
      } catch (error: any) {
        console.error("Places search failed:", error);
        const errorMsg = error.message || "Failed to search places. Please check your API configuration.";
        setError(errorMsg);
        setPredictions([]);
        setShowDropdown(false);
        setIsLoading(false);
      }
    },
    [isMapLoaded]
  );

  // Handle search input change with debounce
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const query = e.target.value;
    setSearchQuery(query);
    
    // Clear predictions and hide dropdown if query is empty
    if (!query.trim()) {
      setPredictions([]);
      setShowDropdown(false);
      setError(null);
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
      return;
    }

    // Show dropdown when user starts typing (will be populated when results come)
    setShowDropdown(true);

    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    debounceRef.current = setTimeout(() => {
      searchPlaces(query);
    }, 300);
  };

  // Handle place selection
  const handleSelectPlace = async (prediction: PlacePrediction) => {
    if (!isMapLoaded) return;

    // Initialize PlacesService if not already done
    if (!placesServiceRef.current) {
      if (mapRef.current) {
        placesServiceRef.current = new google.maps.places.PlacesService(mapRef.current);
      } else {
        // Create a dummy div for PlacesService (required by API)
        const dummyDiv = document.createElement("div");
        placesServiceRef.current = new google.maps.places.PlacesService(dummyDiv);
      }
    }

    setIsLoading(true);
    setShowDropdown(false);
    setSearchQuery(prediction.description);

    try {
      placesServiceRef.current.getDetails(
        {
          placeId: prediction.place_id,
          fields: ["geometry", "formatted_address", "place_id", "name"],
        },
        (result, status) => {
          setIsLoading(false);
          
          if (status === google.maps.places.PlacesServiceStatus.OK && result?.geometry?.location) {
            const location: Location = {
              latitude: result.geometry.location.lat(),
              longitude: result.geometry.location.lng(),
              address: result.formatted_address || prediction.description,
              name: result.name || undefined,
              placeId: result.place_id,
            };

            onChange(location);
            setError(null);

            // Update map and marker
            if (mapRef.current && markerRef.current) {
              mapRef.current.panTo(result.geometry.location);
              markerRef.current.setPosition(result.geometry.location);
            }
          } else {
            console.error("Failed to get place details:", status);
            setError(`Failed to get location details: ${status}`);
          }
        }
      );
    } catch (error: any) {
      console.error("Failed to get place details:", error);
      setError(error.message || "Failed to get location details");
      setIsLoading(false);
    }
  };

  // Clear selection
  const handleClear = () => {
    setSearchQuery("");
    setPredictions([]);
    setShowDropdown(false);
    setError(null);
    onChange(undefined);
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
  };

  // Get current location
  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser");
      return;
    }

    setIsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        reverseGeocode(latitude, longitude);
        
        // Update map
        if (mapRef.current && markerRef.current) {
          const latLng = new google.maps.LatLng(latitude, longitude);
          mapRef.current.panTo(latLng);
          markerRef.current.setPosition(latLng);
        }
        setIsLoading(false);
      },
      (error) => {
        console.error("Geolocation error:", error);
        alert("Unable to get your location. Please search or click on the map.");
        setIsLoading(false);
      }
    );
  };

  return (
    <div className={`space-y-2 ${className}`}>
      {label && (
        <div className="flex items-center justify-between">
          <Label className="text-zinc-700 dark:text-zinc-300">{label}</Label>
          {onSchoolStopChange && (
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="isSchoolStop"
                checked={isSchoolStop}
                onChange={(e) => onSchoolStopChange(e.target.checked)}
                disabled={disabled}
                className="w-4 h-4 rounded border-zinc-300 dark:border-zinc-700 text-indigo-600 focus:ring-indigo-500"
              />
              <Label htmlFor="isSchoolStop" className="text-sm text-zinc-600 dark:text-zinc-400 cursor-pointer flex items-center gap-1">
                <School className="w-3.5 h-3.5" />
                School Stop
              </Label>
            </div>
          )}
        </div>
      )}

      <div className="relative" ref={dropdownRef}>
        {/* Search Input */}
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
          <Input
            value={searchQuery}
            onChange={handleSearchChange}
            onFocus={() => {
              if (predictions.length > 0) {
                setShowDropdown(true);
              } else if (searchQuery.trim()) {
                // If there's a query but no predictions yet, trigger search
                searchPlaces(searchQuery);
              }
            }}
            placeholder={placeholder}
            disabled={disabled || !isMapLoaded}
            className="pl-9 pr-20 dark:bg-zinc-900 dark:border-zinc-700"
          />
          <div className="absolute right-2 top-1.5 flex items-center gap-1">
            {isLoading && <Loader2 className="w-4 h-4 animate-spin text-zinc-400" />}
            {value && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={handleClear}
                disabled={disabled}
              >
                <X className="w-3.5 h-3.5" />
              </Button>
            )}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={getCurrentLocation}
              disabled={disabled || !isMapLoaded}
              title="Use current location"
            >
              <Navigation className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>

        {/* Error message */}
        {error && (
          <p className="text-xs text-amber-600 dark:text-amber-400 mt-1">{error}</p>
        )}

        {/* Predictions Dropdown */}
        {showDropdown && (
          <div className="absolute z-50 w-full mt-1 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg shadow-lg max-h-60 overflow-y-auto">
            {isLoading ? (
              <div className="px-3 py-4 text-center text-sm text-zinc-500 dark:text-zinc-400">
                <Loader2 className="w-4 h-4 animate-spin mx-auto mb-2" />
                Searching...
              </div>
            ) : predictions.length > 0 ? (
              predictions.map((prediction) => {
                const mainText = prediction.structured_formatting?.main_text || prediction.description || "Unknown";
                const secondaryText = prediction.structured_formatting?.secondary_text || "";
                
                return (
                  <button
                    key={prediction.place_id}
                    type="button"
                    onClick={() => handleSelectPlace(prediction)}
                    className="w-full px-3 py-2 text-left hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-start gap-2 transition-colors"
                  >
                    <MapPin className="w-4 h-4 text-zinc-400 mt-0.5 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                        {mainText}
                      </p>
                      {secondaryText && (
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                          {secondaryText}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })
            ) : searchQuery.trim() && !error ? (
              <div className="px-3 py-4 text-center text-sm text-zinc-500 dark:text-zinc-400">
                No places found for "{searchQuery}"
              </div>
            ) : null}
          </div>
        )}
      </div>

      {/* Selected Location Display */}
      {value && (
        <div className="p-3 bg-zinc-50 dark:bg-zinc-900/50 rounded-lg border border-zinc-200 dark:border-zinc-700">
          <div className="flex items-start gap-2">
            <MapPin className={`w-4 h-4 mt-0.5 flex-shrink-0 ${isSchoolStop ? "text-amber-500" : "text-indigo-500"}`} />
            <div className="flex-1 min-w-0">
              {value.name && (
                <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 mb-1">{value.name}</p>
              )}
              <p className="text-sm text-zinc-900 dark:text-zinc-100">{value.address}</p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 font-mono">
                {value.latitude.toFixed(6)}, {value.longitude.toFixed(6)}
              </p>
            </div>
            {isSchoolStop && (
              <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-900">
                <School className="w-3 h-3 mr-1" />
                School
              </Badge>
            )}
          </div>
        </div>
      )}

      {/* Map Toggle */}
      {isMapLoaded && (
        <div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowMap(!showMap)}
            disabled={disabled}
            className="text-xs"
          >
            <MapPin className="w-3.5 h-3.5 mr-1" />
            {showMap ? "Hide Map" : "Show Map & Pick Location"}
          </Button>
        </div>
      )}

      {/* Map Container */}
      {showMap && (
        <div
          ref={mapContainerRef}
          className="w-full h-64 rounded-lg border border-zinc-200 dark:border-zinc-700 overflow-hidden"
        />
      )}
    </div>
  );
}

