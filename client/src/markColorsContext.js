import { createContext, useContext } from 'react'
import { CLASSIC_MARKS } from './colors'

// Colours of ✕ and ○ in the current game ({ [mark]: { hex, light, dark } }); classic outside games.
export const MarkColorsContext = createContext(CLASSIC_MARKS)

export const useMarkColors = () => useContext(MarkColorsContext)
