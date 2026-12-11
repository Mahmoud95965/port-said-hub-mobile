// Map tab — renders the shared MapScreen (src/components/MapScreen.tsx)
// lifted above the tab bar. The Stack route app/map.tsx hosts the same
// component (without the lift) so /map and its deep links keep working.
import { MapScreen } from '@/components/MapScreen';

export default function MapTabScreen() {
  return <MapScreen inTab />;
}
