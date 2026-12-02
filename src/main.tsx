import '@fontsource/dm-serif-display/400.css'
import '@fontsource-variable/work-sans'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { HolidayLayer, HolidayPopup } from './components/Holiday'
import { UpdatePrompt } from './components/UpdatePrompt'
import { activeHoliday } from './game/holidays'
import { installCounter } from './game/counter'
import { installKeyboardWatch } from './game/keyboard'
import { installAudio } from './game/sound'
import './styles.css'

installAudio()
installKeyboardWatch()
installCounter()

const holiday = activeHoliday()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
    {holiday && <HolidayLayer id={holiday.id} />}
    <HolidayPopup />
    <UpdatePrompt />
  </StrictMode>,
)
