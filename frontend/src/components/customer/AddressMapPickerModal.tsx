import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Check,
  Crosshair,
  Loader2,
  MapPin,
  Search,
  X,
} from 'lucide-react';

interface AddressMapPickerModalProps {
  open: boolean;
  initialAddress: string;
  onClose: () => void;
  onConfirm: (address: string, coords: { lat: number; lng: number }) => void;
  notify: (
    type: 'success' | 'error' | 'warning' | 'info',
    title: string,
    description?: string
  ) => void;
}

interface NominatimAddressParts {
  house_number?: string;
  road?: string;
  pedestrian?: string;
  suburb?: string;
  quarter?: string;
  neighbourhood?: string;
  city_district?: string;
  district?: string;
  county?: string;
  city?: string;
  town?: string;
  village?: string;
  state?: string;
}

interface NominatimResult {
  place_id: number;
  lat: string;
  lon: string;
  display_name: string;
  address?: NominatimAddressParts;
}

// Default center: UEH Cơ sở A, Quận 3, TP.HCM
const DEFAULT_COORDS = { lat: 10.7827, lng: 106.6957 };

function formatVietnameseAddress(data: {
  display_name?: string;
  address?: NominatimAddressParts;
}): string {
  const a = data.address;
  if (!a) return data.display_name ?? '';

  const street = [a.house_number, a.road || a.pedestrian].filter(Boolean).join(' ').trim();
  const ward = a.quarter || a.suburb || a.neighbourhood || a.village || '';
  const district = a.city_district || a.district || a.county || '';
  const city = a.city || a.town || a.state || '';

  const parts = [street, ward, district, city].filter(Boolean);
  // Deduplicate adjacent identical segments
  const uniqueParts = parts.filter(
    (part, idx) =>
      parts.findIndex((p) => p.toLowerCase() === part.toLowerCase()) === idx
  );

  if (uniqueParts.length >= 2) {
    return uniqueParts.join(', ');
  }
  return data.display_name ?? uniqueParts.join(', ');
}

function createPinIcon(): L.DivIcon {
  return L.divIcon({
    className: 'lotus-leaflet-pin',
    html: `
      <div style="position:relative;width:36px;height:44px;display:flex;align-items:center;justify-content:center;">
        <span style="position:absolute;bottom:2px;width:14px;height:6px;border-radius:999px;background:rgba(17,24,39,0.28);filter:blur(2px);"></span>
        <svg width="34" height="42" viewBox="0 0 34 42" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter:drop-shadow(0 6px 12px rgba(94,39,247,0.38));">
          <path d="M17 0C7.611 0 0 7.611 0 17C0 28.9 15.2 40.9 15.85 41.4C16.53 41.93 17.47 41.93 18.15 41.4C18.8 40.9 34 28.9 34 17C34 7.611 26.389 0 17 0Z" fill="#5E27F7"/>
          <circle cx="17" cy="16.5" r="7" fill="white"/>
          <circle cx="17" cy="16.5" r="3.4" fill="#FF559D"/>
        </svg>
      </div>
    `,
    iconSize: [36, 44],
    iconAnchor: [18, 42],
  });
}

export const AddressMapPickerModal: React.FC<AddressMapPickerModalProps> = ({
  open,
  initialAddress,
  onClose,
  onConfirm,
  notify,
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const abortReverseRef = useRef<AbortController | null>(null);

  const [coords, setCoords] = useState<{ lat: number; lng: number }>(DEFAULT_COORDS);
  const [addressText, setAddressText] = useState(initialAddress);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<NominatimResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [reversing, setReversing] = useState(false);
  const [locatingGps, setLocatingGps] = useState(false);

  const reverseGeocode = useCallback(async (lat: number, lng: number) => {
    abortReverseRef.current?.abort();
    const controller = new AbortController();
    abortReverseRef.current = controller;
    setReversing(true);
    try {
      const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
        lat.toFixed(6)
      )}&lon=${encodeURIComponent(lng.toFixed(6))}&accept-language=vi&addressdetails=1`;
      const res = await fetch(url, {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) throw new Error('Reverse geocoding failed');
      const data = (await res.json()) as {
        display_name?: string;
        address?: NominatimAddressParts;
      };
      const formatted = formatVietnameseAddress(data);
      if (formatted) {
        setAddressText(formatted);
      }
    } catch (err) {
      if ((err as Error).name === 'AbortError') return;
      // Fallback: keep coordinates visible so user can still edit manually
      setAddressText((prev) => prev || `${lat.toFixed(5)}, ${lng.toFixed(5)}`);
    } finally {
      setReversing(false);
    }
  }, []);

  const movePinTo = useCallback(
    (lat: number, lng: number, shouldReverse = true, zoom?: number) => {
      setCoords({ lat, lng });
      if (markerRef.current) {
        markerRef.current.setLatLng([lat, lng]);
      }
      if (mapRef.current) {
        mapRef.current.flyTo([lat, lng], zoom ?? Math.max(mapRef.current.getZoom(), 16), {
          duration: 0.65,
        });
      }
      if (shouldReverse) {
        void reverseGeocode(lat, lng);
      }
    },
    [reverseGeocode]
  );

  // Initialize Leaflet map when modal opens
  useEffect(() => {
    if (!open) return;
    setAddressText(initialAddress);
    setSearchQuery('');
    setSearchResults([]);

    const container = mapContainerRef.current;
    if (!container) return;

    const map = L.map(container, {
      center: [DEFAULT_COORDS.lat, DEFAULT_COORDS.lng],
      zoom: 16,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const marker = L.marker([DEFAULT_COORDS.lat, DEFAULT_COORDS.lng], {
      draggable: true,
      icon: createPinIcon(),
    }).addTo(map);

    marker.on('dragend', () => {
      const pos = marker.getLatLng();
      setCoords({ lat: pos.lat, lng: pos.lng });
      void reverseGeocode(pos.lat, pos.lng);
    });

    map.on('click', (e: L.LeafletMouseEvent) => {
      const { lat, lng } = e.latlng;
      marker.setLatLng([lat, lng]);
      setCoords({ lat, lng });
      void reverseGeocode(lat, lng);
    });

    mapRef.current = map;
    markerRef.current = marker;

    // Ensure Leaflet renders tiles cleanly after modal mount transition
    const resizeTimer = window.setTimeout(() => {
      map.invalidateSize();
    }, 120);

    // If user already typed an address in CartDrawer, locate it on the map automatically
    if (initialAddress.trim().length >= 4) {
      const q = encodeURIComponent(initialAddress.trim());
      fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${q}&countrycodes=vn&accept-language=vi&addressdetails=1&limit=1`
      )
        .then((r) => (r.ok ? r.json() : []))
        .then((list: NominatimResult[]) => {
          if (list.length > 0 && mapRef.current && markerRef.current) {
            const lat = parseFloat(list[0].lat);
            const lng = parseFloat(list[0].lon);
            if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
              setCoords({ lat, lng });
              markerRef.current.setLatLng([lat, lng]);
              mapRef.current.setView([lat, lng], 16);
            }
          }
        })
        .catch(() => {
          // ignore silent initial geocode error
        });
    }

    return () => {
      window.clearTimeout(resizeTimer);
      abortReverseRef.current?.abort();
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, [open, initialAddress, reverseGeocode]);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const handleSearchAddress = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    setSearching(true);
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(
        q
      )}&countrycodes=vn&accept-language=vi&addressdetails=1&limit=5`;
      const res = await fetch(url, { headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error('Không thể tìm kiếm địa chỉ');
      const data = (await res.json()) as NominatimResult[];
      setSearchResults(data);
      if (data.length === 0) {
        notify('info', 'Không tìm thấy vị trí', 'Thử nhập thêm tên quận/huyện hoặc thành phố.');
      }
    } catch {
      notify('error', 'Lỗi tìm kiếm bản đồ', 'Không thể kết nối dịch vụ định vị OpenStreetMap.');
    } finally {
      setSearching(false);
    }
  };

  const handleSelectSearchResult = (item: NominatimResult) => {
    const lat = parseFloat(item.lat);
    const lng = parseFloat(item.lon);
    if (Number.isNaN(lat) || Number.isNaN(lng)) return;
    const formatted = formatVietnameseAddress(item);
    setAddressText(formatted);
    setSearchResults([]);
    movePinTo(lat, lng, false, 17);
  };

  const handleLocateGps = () => {
    if (!navigator.geolocation) {
      notify('warning', 'Trình duyệt không hỗ trợ GPS', 'Vui lòng kéo ghim trên bản đồ để chọn vị trí.');
      return;
    }
    setLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        movePinTo(latitude, longitude, true, 17);
        setLocatingGps(false);
        notify('success', 'Đã định vị GPS thành công', 'Bạn có thể kéo ghim để chỉnh chính xác vị trí nhận hàng.');
      },
      (err) => {
        setLocatingGps(false);
        const reason =
          err.code === err.PERMISSION_DENIED
            ? 'Bạn chưa cấp quyền truy cập vị trí cho trình duyệt.'
            : 'Không thể lấy tọa độ GPS hiện tại, hãy chọn trực tiếp trên bản đồ.';
        notify('warning', 'Chưa lấy được vị trí GPS', reason);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const handleConfirm = () => {
    const trimmed = addressText.trim();
    if (!trimmed) {
      notify('warning', 'Chưa có địa chỉ nhận hàng', 'Vui lòng chọn điểm trên bản đồ hoặc nhập địa chỉ.');
      return;
    }
    onConfirm(trimmed, coords);
    onClose();
  };

  if (!open) return null;

  const modal = (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center bg-[#0d0b14]/55 p-3 backdrop-blur-sm sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Định vị địa chỉ nhận hàng trên bản đồ Leaflet"
      onClick={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-[26px] bg-white shadow-2xl ring-1 ring-[#ecebf0]"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#ecebf0] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#f3eeff] text-[#5e27f7]">
              <MapPin className="h-4.5 w-4.5" />
            </span>
            <div>
              <h3 className="font-display text-base font-bold text-[#14121a]">
                Định vị địa chỉ nhận hàng
              </h3>
              <p className="text-xs text-[#6f6d78]">
                Chạm lên bản đồ, kéo ghim hoặc dùng GPS để lấy vị trí chính xác
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#f5f5f7] text-[#374151] transition hover:bg-[#14121a] hover:text-white"
            aria-label="Đóng bản đồ"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Search & GPS Controls */}
        <div className="relative border-b border-[#ecebf0] bg-[#FAFAFC] px-5 py-3">
          <form onSubmit={(e) => void handleSearchAddress(e)} className="flex flex-wrap gap-2">
            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9e9ca8]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm tên đường, tòa nhà, quận/huyện..."
                className="w-full rounded-[12px] border border-[#e2e1e8] bg-white py-2 pl-9 pr-3 text-xs font-medium text-[#14121a] outline-none transition focus:border-[#5e27f7]"
              />
            </div>

            <button
              type="submit"
              disabled={searching}
              className="inline-flex items-center gap-1.5 rounded-[12px] bg-[#14121a] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#5e27f7] disabled:opacity-60"
            >
              {searching ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Search className="h-3.5 w-3.5" />
              )}
              <span>Tìm</span>
            </button>

            <button
              type="button"
              onClick={handleLocateGps}
              disabled={locatingGps}
              className="inline-flex items-center gap-1.5 rounded-[12px] border border-[#d8ccff] bg-[#f3eeff] px-3.5 py-2 text-xs font-semibold text-[#5e27f7] transition hover:bg-[#e7dcff] disabled:opacity-60"
            >
              {locatingGps ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Crosshair className="h-3.5 w-3.5" />
              )}
              <span>Định vị GPS</span>
            </button>
          </form>

          {/* Search Suggestions Dropdown */}
          {searchResults.length > 0 && (
            <div className="absolute left-5 right-5 top-full z-[1200] mt-1 max-h-52 overflow-y-auto rounded-2xl border border-[#ecebf0] bg-white p-1.5 shadow-xl">
              {searchResults.map((item) => (
                <button
                  key={item.place_id}
                  type="button"
                  onClick={() => handleSelectSearchResult(item)}
                  className="flex w-full items-start gap-2 rounded-xl px-3 py-2 text-left text-xs text-[#14121a] transition hover:bg-[#f5f3ff]"
                >
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#5e27f7]" />
                  <span className="line-clamp-2">{formatVietnameseAddress(item)}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Interactive Leaflet Map Canvas */}
        <div className="relative h-[300px] w-full bg-[#e9edf2] sm:h-[340px]">
          <div ref={mapContainerRef} className="h-full w-full" />

          {/* Coordinates Pill */}
          <div className="pointer-events-none absolute bottom-3 left-3 z-[400] rounded-full bg-white/95 px-3 py-1 font-mono text-[10.5px] font-semibold text-[#374151] shadow-sm ring-1 ring-black/5">
            {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
          </div>
        </div>

        {/* Editable Confirmed Address Footer */}
        <div className="space-y-3 border-t border-[#ecebf0] bg-white px-5 py-4">
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label
                htmlFor="leaflet-editable-address"
                className="text-xs font-semibold text-[#14121a]"
              >
                Địa chỉ đã định vị (bạn có thể chỉnh sửa thêm số nhà / tầng)
              </label>
              {reversing && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#5e27f7]">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Đang lấy địa chỉ...
                </span>
              )}
            </div>
            <input
              id="leaflet-editable-address"
              type="text"
              value={addressText}
              onChange={(e) => setAddressText(e.target.value)}
              placeholder="Chọn vị trí trên bản đồ hoặc nhập chi tiết địa chỉ..."
              className="w-full rounded-[12px] border border-[#e2e1e8] bg-[#FAFAFC] px-3.5 py-2.5 text-sm text-[#14121a] outline-none transition focus:border-[#5e27f7] focus:bg-white"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="btn-outline-pill !min-h-[40px] !px-4 !py-2 !text-xs"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className="btn-violet !min-h-[40px] !px-5 !py-2 !text-xs"
            >
              <Check className="h-4 w-4" />
              <span>Xác nhận địa chỉ này</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modal, document.body) : modal;
};
