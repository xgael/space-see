import { Globe } from './features/globe/Globe'
import { Panel } from './features/panel/Panel'
import { SearchBar } from './features/panel/SearchBar'
import { LoadingScreen } from './features/onboarding/LoadingScreen'
import { Tour } from './features/onboarding/Tour'
import { DidYouKnow } from './features/onboarding/DidYouKnow'

export default function App() {
  return (
    <div className="relative h-screen w-screen overflow-hidden bg-space-bg">
      <Globe />
      <SearchBar />
      <Panel />
      <Tour />
      <DidYouKnow />
      <LoadingScreen />
    </div>
  )
}
