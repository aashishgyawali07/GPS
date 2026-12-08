export type LocationRow = {
  id: string;
  latitude: number;
  longitude: number;
  accuracy_meters: number | null;
  maps_url: string;
  captured_at: string;
  created_at: string;
};
