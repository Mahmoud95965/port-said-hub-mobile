// /map Stack route (preserved) — renders the shared MapScreen so the
// /map deep link and its params (?from=&to= / ?line= / ?place= / ?cat=)
// keep working exactly as before. The Map tab hosts the same component
// via app/(tabs)/map.tsx.
import { MapScreen } from '@/components/MapScreen';

export default function MapStackScreen() {
  return <MapScreen />;
}
